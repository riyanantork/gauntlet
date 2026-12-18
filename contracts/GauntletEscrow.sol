// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

/// @title GauntletEscrow
/// @notice Six-decimal USDC competition escrow with bounded, permissionless expiry settlement.
/// @dev Intended compiler: Solidity 0.8.28, Cancun, OpenZeppelin Contracts 5.6.1.
/// The constructor token must be the trusted, exact-transfer USDC deployment; no token address is hardcoded.
/// Fees are charged on top at creation and are not refundable. Scores remain editable until settlement.
/// Pausing only blocks new bounties and new entries; existing bounty operations and payouts remain available.
contract GauntletEscrow is Ownable2Step, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    uint256 public constant MAX_PLACES = 10;
    uint256 public constant MAX_ACTIVE_ENTRIES = 100;
    uint256 public constant MAX_PAGE_SIZE = 50;
    uint256 public constant MAX_FEE_BPS = 500;
    uint256 public constant MIN_PRIZE = 1e6;
    uint256 public constant MIN_DURATION = 5 minutes;
    uint256 public constant MAX_DURATION = 90 days;
    uint256 public constant JUDGING_GRACE = 14 days;
    uint256 public constant MAX_METADATA_BYTES = 6000;
    uint256 public constant MAX_ENTRY_BYTES = 2500;
    uint16 public constant MAX_SCORE = 1000;
    uint256 private constant BPS_DENOMINATOR = 10_000;

    enum Status { Open, Finalized, Refunded, Cancelled }

    struct Bounty {
        address host;
        uint64 deadline;
        uint64 createdBlock;
        uint64 settledBlock;
        uint256 prize;
        uint256 fee;
        uint8 places;
        Status status;
        uint32 entryCount;
        uint32 activeEntryCount;
        string metadata;
        uint16[] payoutBps;
    }

    struct Entry {
        address maker;
        uint64 submittedAt;
        uint16 score;
        bool scored;
        bool disqualified;
        string content;
    }

    struct Payout {
        uint256 entryId;
        address maker;
        uint256 amount;
    }

    IERC20 private immutable _usdc;
    uint16 private _feeBps;
    address private _treasury;
    uint256 private _bountyCount;
    mapping(uint256 => Bounty) private _bounties;
    mapping(uint256 => mapping(uint256 => Entry)) private _entries;
    mapping(uint256 => mapping(address => uint256)) private _entryIdOf;
    mapping(uint256 => Payout[]) private _payouts;

    /// @notice USDC owed to each recipient following a failed outgoing payment.
    mapping(address => uint256) public pendingWithdrawals;

    mapping(uint256 => uint256[]) private _activeIds;
    mapping(uint256 => mapping(uint256 => uint256)) private _activePos;

    error ZeroAddress();
    error InvalidFee();
    error InvalidPlaces();
    error InvalidPayoutBps();
    error PrizeTooSmall();
    error InvalidDeadline();
    error InvalidMetadata();
    error InvalidContent();
    error UnknownBounty(uint256 bountyId);
    error UnknownEntry(uint256 bountyId, uint256 entryId);
    error BountyNotOpen();
    error NotHost();
    error HostCannotEnter();
    error DeadlinePassed();
    error DeadlineNotReached();
    error GraceNotElapsed();
    error AlreadyEntered();
    error NoEntry();
    error EntryLimitReached();
    error EntryIsDisqualified();
    error InvalidScore();
    error LengthMismatch();
    error InvalidWinnerCount();
    error DuplicateWinner();
    error InvalidWinner();
    error InvalidRanking();
    error HigherScoreOmitted();
    /// @notice The bounty still has active entries and cannot be cancelled.
    error HasEntries();
    error NothingToClaim();
    error BlockNumberOverflow();
    error InvalidFromId();
    error RenounceDisabled();

    event BountyCreated(
        uint256 indexed id, address indexed host, uint256 prize, uint256 fee, uint8 places, uint64 deadline
    );
    event EntrySubmitted(uint256 indexed bountyId, uint256 entryId, address indexed maker);
    event EntryUpdated(uint256 indexed bountyId, uint256 entryId, address indexed maker);
    event EntryDisqualified(uint256 indexed bountyId, uint256 entryId, address indexed maker);
    event EntryScored(uint256 indexed bountyId, uint256 entryId, uint16 score);
    event PrizePaid(uint256 indexed bountyId, uint256 rank, address indexed maker, uint256 entryId, uint256 amount);
    event BountyFinalized(uint256 indexed bountyId, uint256 totalPaid, uint256 refundedToHost);
    event BountyCancelled(uint256 indexed bountyId);
    event FeeUpdated(uint16 bps, address treasury);
    event PayoutDeferred(address indexed recipient, uint256 amount);
    event Claimed(address indexed recipient, uint256 amount);

    modifier onlyHost(uint256 bountyId) {
        if (_bounty(bountyId).host != msg.sender) revert NotHost();
        _;
    }

    /// @notice Initialize the trusted USDC token and two-step owner; both addresses must be nonzero.
    constructor(address usdc_, address owner_) Ownable(owner_) {
        if (usdc_ == address(0) || owner_ == address(0)) revert ZeroAddress();
        _usdc = IERC20(usdc_);
    }

    /// @notice Renouncing ownership is disabled; ownership can only move via the two-step transfer.
    /// @dev Always reverts with RenounceDisabled for the owner; preserves onlyOwner authorization.
    function renounceOwnership() public override onlyOwner {
        revert RenounceDisabled();
    }

    /// @notice Pause new bounty creation and new entry submissions; only the owner may call.
    function pause() external onlyOwner {
        _pause();
    }

    /// @notice Resume new bounty creation and new entry submissions; only the owner may call.
    function unpause() external onlyOwner {
        _unpause();
    }

    /// @notice Configure fees for future bounties only; a positive fee requires a nonzero treasury.
    function setFee(uint16 bps, address treasury_) external onlyOwner nonReentrant {
        if (bps > MAX_FEE_BPS) revert InvalidFee();
        if (bps != 0 && treasury_ == address(0)) revert ZeroAddress();
        _feeBps = bps;
        _treasury = treasury_;
        emit FeeUpdated(bps, treasury_);
    }

    /// @notice Create a bounty, escrow its prize, and immediately transfer its additional fee to treasury.
    /// @dev Metadata is opaque frontend JSON, validated for byte length only. IDs begin at one.
    function createBounty(string calldata metadata, uint256 prize, uint16[] calldata payoutBps, uint64 deadline)
        external whenNotPaused nonReentrant returns (uint256 id)
    {
        uint256 places = payoutBps.length;
        if (places == 0 || places > MAX_PLACES) revert InvalidPlaces();
        uint256 sum;
        for (uint256 i; i < places; ++i) {
            if (i != 0 && payoutBps[i] > payoutBps[i - 1]) revert InvalidPayoutBps();
            sum += payoutBps[i];
        }
        if (sum != BPS_DENOMINATOR) revert InvalidPayoutBps();
        if (prize < MIN_PRIZE) revert PrizeTooSmall();
        if (deadline < block.timestamp + MIN_DURATION || deadline > block.timestamp + MAX_DURATION) {
            revert InvalidDeadline();
        }
        if (bytes(metadata).length == 0 || bytes(metadata).length > MAX_METADATA_BYTES) revert InvalidMetadata();

        uint256 fee = Math.mulDiv(prize, _feeBps, BPS_DENOMINATOR);
        address feeRecipient = _treasury;
        id = ++_bountyCount;
        Bounty storage bounty = _bounties[id];
        bounty.host = msg.sender;
        bounty.deadline = deadline;
        bounty.createdBlock = _blockNumber();
        bounty.prize = prize;
        bounty.fee = fee;
        bounty.places = uint8(places);
        bounty.metadata = metadata;
        bounty.payoutBps = payoutBps;
        emit BountyCreated(id, msg.sender, prize, fee, uint8(places), deadline);

        _usdc.safeTransferFrom(msg.sender, address(this), prize + fee);
        if (fee != 0) _usdc.safeTransfer(feeRecipient, fee);
    }

    /// @notice Submit the caller's sole entry to an open bounty before its deadline; returns a one-based ID.
    /// @dev At most 100 active entries are allowed; disqualified makers cannot re-enter.
    function submitEntry(uint256 bountyId, string calldata content) external whenNotPaused nonReentrant returns (uint256 entryId) {
        Bounty storage bounty = _openBounty(bountyId);
        _requireBeforeDeadline(bounty);
        if (msg.sender == bounty.host) revert HostCannotEnter();
        if (_entryIdOf[bountyId][msg.sender] != 0) revert AlreadyEntered();
        if (bounty.activeEntryCount >= MAX_ACTIVE_ENTRIES) {
            revert EntryLimitReached();
        }
        _validateContent(content);
        entryId = ++bounty.entryCount;
        ++bounty.activeEntryCount;
        _entryIdOf[bountyId][msg.sender] = entryId;
        _entries[bountyId][entryId] = Entry(msg.sender, uint64(block.timestamp), 0, false, false, content);
        _activeIds[bountyId].push(entryId);
        _activePos[bountyId][entryId] = _activeIds[bountyId].length;
        emit EntrySubmitted(bountyId, entryId, msg.sender);
    }

    /// @notice Replace the caller's non-disqualified entry before the deadline, resetting its score and submission timestamp.
    function updateEntry(uint256 bountyId, string calldata content) external nonReentrant {
        Bounty storage bounty = _openBounty(bountyId);
        _requireBeforeDeadline(bounty);
        uint256 entryId = _entryIdOf[bountyId][msg.sender];
        if (entryId == 0) revert NoEntry();
        _validateContent(content);
        Entry storage entry = _entries[bountyId][entryId];
        if (entry.disqualified) revert EntryIsDisqualified();
        entry.content = content;
        entry.submittedAt = uint64(block.timestamp);
        entry.score = 0;
        entry.scored = false;
        emit EntryUpdated(bountyId, entryId, msg.sender);
    }

    /// @notice Let the host permanently disqualify an entry from an open bounty before its deadline.
    /// @dev Frees an active slot without clearing the maker's entry ID or reducing the total entry count.
    function disqualifyEntry(uint256 bountyId, uint256 entryId) external onlyHost(bountyId) nonReentrant {
        Bounty storage bounty = _openBounty(bountyId);
        _requireBeforeDeadline(bounty);
        Entry storage entry = _entry(bountyId, bounty, entryId);
        if (entry.disqualified) revert EntryIsDisqualified();
        entry.disqualified = true;
        --bounty.activeEntryCount;
        uint256 position = _activePos[bountyId][entryId];
        uint256 lastId = _activeIds[bountyId][_activeIds[bountyId].length - 1];
        _activeIds[bountyId][position - 1] = lastId;
        _activePos[bountyId][lastId] = position;
        _activeIds[bountyId].pop();
        delete _activePos[bountyId][entryId];
        emit EntryDisqualified(bountyId, entryId, entry.maker);
    }

    /// @notice Let the host score a non-disqualified entry from zero to MAX_SCORE at any time before settlement.
    function scoreEntry(uint256 bountyId, uint256 entryId, uint16 score)
        external onlyHost(bountyId) nonReentrant
    {
        Bounty storage bounty = _openBounty(bountyId);
        _scoreEntry(bountyId, bounty, entryId, score);
    }

    /// @notice Atomically score multiple non-disqualified entries; arrays must have equal lengths.
    function scoreEntries(uint256 bountyId, uint256[] calldata entryIds, uint16[] calldata scores)
        external onlyHost(bountyId) nonReentrant
    {
        Bounty storage bounty = _openBounty(bountyId);
        if (entryIds.length != scores.length) revert LengthMismatch();
        for (uint256 i; i < entryIds.length; ++i) {
            _scoreEntry(bountyId, bounty, entryIds[i], scores[i]);
        }
    }

    /// @notice After the deadline, settle eligible entries by descending score, lower entry IDs first on ties.
    /// @dev Supply min(places, activeEntryCount) distinct, non-disqualified IDs; unscored entries have score zero.
    /// Rank one uses payoutBps[0]. Missing-place allocations and rounding dust return to the host.
    function finalize(uint256 bountyId, uint256[] calldata rankedEntryIds)
        external onlyHost(bountyId) nonReentrant
    {
        Bounty storage bounty = _openBounty(bountyId);
        if (block.timestamp < bounty.deadline) revert DeadlineNotReached();
        uint256 required = _winnerCount(bounty);
        if (rankedEntryIds.length != required) revert InvalidWinnerCount();
        uint16 lowest = type(uint16).max;
        uint256 lastId;
        for (uint256 i; i < required; ++i) {
            uint256 entryId = rankedEntryIds[i];
            Entry storage entry = _entry(bountyId, bounty, entryId);
            for (uint256 j; j < i; ++j) {
                if (rankedEntryIds[j] == entryId) revert DuplicateWinner();
            }
            if (entry.disqualified) revert InvalidWinner();
            if (entry.score > lowest || (entry.score == lowest && entryId < lastId)) revert InvalidRanking();
            lowest = entry.score;
            lastId = entryId;
        }
        if (required != 0) {
            for (uint256 i; i < _activeIds[bountyId].length; ++i) {
                uint256 entryId = _activeIds[bountyId][i];
                Entry storage entry = _entries[bountyId][entryId];
                bool selected;
                for (uint256 j; j < required; ++j) {
                    if (rankedEntryIds[j] == entryId) {
                        selected = true;
                        break;
                    }
                }
                if (!selected && !entry.disqualified
                    && (entry.score > lowest || (entry.score == lowest && entryId < lastId))) {
                    revert HigherScoreOmitted();
                }
            }
        }
        _settle(bountyId, bounty, rankedEntryIds, required == 0 ? Status.Refunded : Status.Finalized);
    }

    /// @notice Anyone may settle after the judging grace, ranking all eligible entries by score, lower IDs first on ties.
    /// @dev Unscored entries have score zero. Only non-disqualified entries qualify; none means a full refund and Refunded status.
    function settleExpired(uint256 bountyId) external nonReentrant {
        Bounty storage bounty = _openBounty(bountyId);
        if (block.timestamp < uint256(bounty.deadline) + JUDGING_GRACE) revert GraceNotElapsed();
        uint256 count = _winnerCount(bounty);
        uint256[] memory winners = new uint256[](count);
        for (uint256 rank; rank < count; ++rank) {
            uint256 bestId;
            uint16 bestScore;
            // Active IDs are unordered; explicitly favor the lower ID on equal scores.
            for (uint256 i; i < _activeIds[bountyId].length; ++i) {
                uint256 entryId = _activeIds[bountyId][i];
                Entry storage entry = _entries[bountyId][entryId];
                bool selected;
                for (uint256 j; j < rank; ++j) {
                    if (winners[j] == entryId) {
                        selected = true;
                        break;
                    }
                }
                if (!selected && !entry.disqualified && (bestId == 0 || entry.score > bestScore
                    || (entry.score == bestScore && entryId < bestId))) {
                    bestId = entryId;
                    bestScore = entry.score;
                }
            }
            winners[rank] = bestId;
        }
        _settle(bountyId, bounty, winners, count == 0 ? Status.Refunded : Status.Finalized);
    }

    /// @notice Let the host cancel an open bounty with no active entries, refunding only the prize, never the creation fee.
    /// @dev Cancellation is allowed when every previously submitted entry has been disqualified.
    function cancelBounty(uint256 bountyId) external onlyHost(bountyId) nonReentrant {
        Bounty storage bounty = _openBounty(bountyId);
        if (bounty.activeEntryCount != 0) revert HasEntries();
        bounty.status = Status.Cancelled;
        bounty.settledBlock = _blockNumber();
        emit BountyCancelled(bountyId);
        _payOrDefer(bounty.host, bounty.prize);
    }

    /// @notice Withdraw all of the caller's deferred USDC; a failed transfer reverts and preserves the credit.
    function claim() external nonReentrant {
        uint256 amount = pendingWithdrawals[msg.sender];
        if (amount == 0) revert NothingToClaim();
        pendingWithdrawals[msg.sender] = 0;
        _usdc.safeTransfer(msg.sender, amount);
        emit Claimed(msg.sender, amount);
    }

    /// @notice Return the number of bounties created; valid bounty IDs are one through this count.
    function bountyCount() external view returns (uint256) { return _bountyCount; }

    /// @notice Return an existing bounty, including activeEntryCount, frontend metadata, and payout basis points.
    function getBounty(uint256 id) external view returns (Bounty memory) { return _bounty(id); }

    /// @notice Return up to limit bounties including activeEntryCount; array index i corresponds to bounty ID fromId + i.
    /// @dev fromId must be at least one. A starting ID beyond bountyCount returns an empty array.
    function getBounties(uint256 fromId, uint256 limit) external view returns (Bounty[] memory result) {
        if (fromId == 0) revert InvalidFromId();
        if (fromId > _bountyCount || limit == 0) return new Bounty[](0);
        uint256 count = Math.min(limit, _bountyCount - fromId + 1);
        result = new Bounty[](count);
        for (uint256 i; i < count; ++i) result[i] = _bounties[fromId + i];
    }

    /// @notice Return an existing one-based entry from an existing bounty, including its disqualified flag.
    function getEntry(uint256 bountyId, uint256 entryId) external view returns (Entry memory) {
        return _entry(bountyId, _bounty(bountyId), entryId);
    }

    /// @notice Return all entries including disqualified flags; array index i corresponds to entry ID i + 1.
    /// @dev Unbounded for bounties with a long removal history; clients should prefer getEntriesPage.
    function getEntries(uint256 bountyId) external view returns (Entry[] memory result) {
        Bounty storage bounty = _bounty(bountyId);
        result = new Entry[](bounty.entryCount);
        for (uint256 i; i < result.length; ++i) result[i] = _entries[bountyId][i + 1];
    }

    /// @notice Return a bounded page of entries; array index i corresponds to entry ID fromId + i.
    /// @dev Requires an existing bounty (UnknownBounty) and fromId >= 1 (InvalidFromId).
    /// Returns at most min(limit, MAX_PAGE_SIZE, entryCount - fromId + 1) entries.
    /// Returns an empty array if fromId exceeds entryCount or limit is zero.
    function getEntriesPage(uint256 bountyId, uint256 fromId, uint256 limit)
        external view returns (Entry[] memory page)
    {
        Bounty storage bounty = _bounty(bountyId);
        if (fromId == 0) revert InvalidFromId();
        if (fromId > bounty.entryCount || limit == 0) return new Entry[](0);
        uint256 count = Math.min(Math.min(limit, MAX_PAGE_SIZE), uint256(bounty.entryCount) - fromId + 1);
        page = new Entry[](count);
        for (uint256 i; i < count; ++i) page[i] = _entries[bountyId][fromId + i];
    }

    /// @notice Return a copy of the existing bounty's active entry IDs, bounded by MAX_ACTIVE_ENTRIES.
    /// @dev Reverts with UnknownBounty for an unknown bounty. Order is not guaranteed to be ascending.
    function getActiveEntryIds(uint256 bountyId) external view returns (uint256[] memory) {
        _bounty(bountyId);
        return _activeIds[bountyId];
    }

    /// @notice Return a maker's entry ID, or zero if the maker has not entered (including unknown bounty IDs).
    function entryIdOf(uint256 bountyId, address maker) external view returns (uint256) {
        return _entryIdOf[bountyId][maker];
    }

    /// @notice Return recorded prize allocations, including those credited for later withdrawal.
    function getPayouts(uint256 bountyId) external view returns (Payout[] memory) {
        _bounty(bountyId);
        return _payouts[bountyId];
    }

    /// @notice Return the fee basis points applied only to future bounties.
    function feeBps() external view returns (uint16) { return _feeBps; }

    /// @notice Return the treasury for future creation fees, initially address zero.
    function treasury() external view returns (address) { return _treasury; }

    /// @notice Return the immutable constructor-supplied USDC token.
    function usdc() external view returns (IERC20) { return _usdc; }

    function _bounty(uint256 bountyId) private view returns (Bounty storage bounty) {
        bounty = _bounties[bountyId];
        if (bounty.host == address(0)) revert UnknownBounty(bountyId);
    }

    function _openBounty(uint256 bountyId) private view returns (Bounty storage bounty) {
        bounty = _bounty(bountyId);
        if (bounty.status != Status.Open) revert BountyNotOpen();
    }

    function _entry(uint256 bountyId, Bounty storage bounty, uint256 entryId)
        private view returns (Entry storage entry)
    {
        if (entryId == 0 || entryId > bounty.entryCount) revert UnknownEntry(bountyId, entryId);
        entry = _entries[bountyId][entryId];
    }

    function _requireBeforeDeadline(Bounty storage bounty) private view {
        if (block.timestamp >= bounty.deadline) revert DeadlinePassed();
    }

    function _validateContent(string calldata content) private pure {
        if (bytes(content).length == 0 || bytes(content).length > MAX_ENTRY_BYTES) revert InvalidContent();
    }

    function _scoreEntry(uint256 bountyId, Bounty storage bounty, uint256 entryId, uint16 score) private {
        if (score > MAX_SCORE) revert InvalidScore();
        Entry storage entry = _entry(bountyId, bounty, entryId);
        if (entry.disqualified) revert EntryIsDisqualified();
        entry.score = score;
        entry.scored = true;
        emit EntryScored(bountyId, entryId, score);
    }

    function _winnerCount(Bounty storage bounty) private view returns (uint256 count) {
        return Math.min(bounty.activeEntryCount, bounty.places);
    }

    function _settle(uint256 bountyId, Bounty storage bounty, uint256[] memory winners, Status status) private {
        bounty.status = status;
        bounty.settledBlock = _blockNumber();
        uint256 totalPaid;
        // Record all allocations and settlement effects before making any token calls.
        for (uint256 i; i < winners.length; ++i) {
            uint256 entryId = winners[i];
            address maker = _entries[bountyId][entryId].maker;
            uint256 amount = Math.mulDiv(bounty.prize, bounty.payoutBps[i], BPS_DENOMINATOR);
            totalPaid += amount;
            _payouts[bountyId].push(Payout(entryId, maker, amount));
            emit PrizePaid(bountyId, i + 1, maker, entryId, amount);
        }
        uint256 refund = bounty.prize - totalPaid;
        emit BountyFinalized(bountyId, totalPaid, refund);
        for (uint256 i; i < winners.length; ++i) {
            Payout storage payout = _payouts[bountyId][i];
            _payOrDefer(payout.maker, payout.amount);
        }
        _payOrDefer(bounty.host, refund);
    }

    /// @dev USDC returns bool. Both false returns and transfer reverts become claimable liabilities.
    function _payOrDefer(address recipient, uint256 amount) private {
        if (amount == 0) return;
        try _usdc.transfer(recipient, amount) returns (bool success) {
            if (success) return;
        } catch {}
        pendingWithdrawals[recipient] += amount;
        emit PayoutDeferred(recipient, amount);
    }

    function _blockNumber() private view returns (uint64) {
        if (block.number > type(uint64).max) revert BlockNumberOverflow();
        return uint64(block.number);
    }
}
