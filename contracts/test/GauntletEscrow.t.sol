// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {GauntletEscrow} from "../GauntletEscrow.sol";
import {GauntletEscrowTestBase} from "./GauntletEscrow.Base.t.sol";

/// P1 (create/fund), P2 (entries), P3 (scoring), P9 (deadline gating)
contract GauntletEscrowTest is GauntletEscrowTestBase {
    // ======================= P1 =======================
    function test_P1_CreateAndFund() public {
        uint256 hostBefore = _bal(host);
        uint64 dl = _deadline();
        vm.prank(host);
        uint256 id = esc.createBounty("{\"title\":\"t\"}", PRIZE, _bps3(), dl);

        assertEq(id, 1);
        assertEq(esc.bountyCount(), 1);
        assertEq(_bal(address(esc)), PRIZE);
        assertEq(_bal(host), hostBefore - PRIZE);

        GauntletEscrow.Bounty memory b = esc.getBounty(id);
        assertEq(b.host, host);
        assertEq(b.prize, PRIZE);
        assertEq(b.fee, 0);
        assertEq(b.places, 3);
        assertEq(b.payoutBps.length, 3);
        assertEq(b.payoutBps[0], 5000);
        assertEq(b.payoutBps[1], 3000);
        assertEq(b.payoutBps[2], 2000);
        assertEq(uint8(b.status), uint8(GauntletEscrow.Status.Open));
        assertEq(b.deadline, dl);
        assertEq(b.metadata, "{\"title\":\"t\"}");
        assertEq(b.entryCount, 0);
        assertEq(b.activeEntryCount, 0);
    }

    function test_P1_EmitsBountyCreated() public {
        uint64 dl = _deadline();
        vm.expectEmit(true, true, false, true, address(esc));
        emit GauntletEscrow.BountyCreated(1, host, PRIZE, 0, 3, dl);
        vm.prank(host);
        esc.createBounty("{\"title\":\"t\"}", PRIZE, _bps3(), dl);
    }

    function test_P1_SecondBountyIncrementsCount() public {
        _create3();
        uint256 id2 = _create3();
        assertEq(id2, 2);
        assertEq(esc.bountyCount(), 2);
        assertEq(_bal(address(esc)), 2 * PRIZE);
    }

    function test_P1_RevertPrizeTooSmall() public {
        vm.expectRevert(GauntletEscrow.PrizeTooSmall.selector);
        vm.prank(host);
        esc.createBounty("m", 1e6 - 1, _bps3(), _deadline());
    }

    function test_P1_MinPrizeAccepted() public {
        uint256 id = _create(1e6, _bps3());
        assertEq(esc.getBounty(id).prize, 1e6);
    }

    function test_P1_RevertBadBpsSum() public {
        uint16[] memory b = new uint16[](2);
        b[0] = 5000;
        b[1] = 4000;
        vm.expectRevert(GauntletEscrow.InvalidPayoutBps.selector);
        vm.prank(host);
        esc.createBounty("m", PRIZE, b, _deadline());
    }

    function test_P1_RevertBpsNotDescending() public {
        uint16[] memory b = new uint16[](2);
        b[0] = 4000;
        b[1] = 6000;
        vm.expectRevert(GauntletEscrow.InvalidPayoutBps.selector);
        vm.prank(host);
        esc.createBounty("m", PRIZE, b, _deadline());
    }

    function test_P1_RevertBadPlaces() public {
        uint16[] memory b = new uint16[](0);
        vm.expectRevert(GauntletEscrow.InvalidPlaces.selector);
        vm.prank(host);
        esc.createBounty("m", PRIZE, b, _deadline());
    }

    function test_P1_RevertBadDeadline() public {
        uint16[] memory b = _bps3();
        vm.startPrank(host);
        vm.expectRevert(GauntletEscrow.InvalidDeadline.selector);
        esc.createBounty("m", PRIZE, b, uint64(block.timestamp + 5 minutes - 1));
        vm.expectRevert(GauntletEscrow.InvalidDeadline.selector);
        esc.createBounty("m", PRIZE, b, uint64(block.timestamp + 90 days + 1));
        vm.expectRevert(GauntletEscrow.InvalidDeadline.selector);
        esc.createBounty("m", PRIZE, b, uint64(block.timestamp - 1));
        // boundaries are accepted
        esc.createBounty("m", PRIZE, b, uint64(block.timestamp + 5 minutes));
        esc.createBounty("m", PRIZE, b, uint64(block.timestamp + 90 days));
        vm.stopPrank();
    }

    function test_P1_RevertEmptyMetadata() public {
        vm.expectRevert(GauntletEscrow.InvalidMetadata.selector);
        vm.prank(host);
        esc.createBounty("", PRIZE, _bps3(), _deadline());
    }

    function test_P1_RevertNoAllowance() public {
        address h2 = makeAddr("host2");
        usdc.mint(h2, 5_000e6);
        vm.expectRevert(abi.encodeWithSelector(IERC20Errors.ERC20InsufficientAllowance.selector, address(esc), 0, PRIZE));
        vm.prank(h2);
        esc.createBounty("m", PRIZE, _bps3(), _deadline());
    }

    function test_P1_Fee250_ChargedOnTopToTreasury() public {
        vm.prank(owner);
        esc.setFee(250, treasury);
        uint256 hostBefore = _bal(host);
        uint256 id = _create3();
        uint256 fee = 25e6; // 2.5% of 1000e6
        assertEq(esc.getBounty(id).fee, fee);
        assertEq(_bal(address(esc)), PRIZE);
        assertEq(_bal(treasury), fee);
        assertEq(_bal(host), hostBefore - PRIZE - fee);
    }

    function test_P1_SetFeeOnlyOwnerAndBounded() public {
        vm.prank(rando);
        vm.expectRevert();
        esc.setFee(100, treasury);
        vm.startPrank(owner);
        vm.expectRevert(GauntletEscrow.InvalidFee.selector);
        esc.setFee(501, treasury);
        vm.expectRevert(GauntletEscrow.ZeroAddress.selector);
        esc.setFee(100, address(0));
        vm.stopPrank();
    }

    // ======================= P2 =======================
    function test_P2_EntriesGetSequentialIds() public {
        uint256 id = _create3();
        assertEq(_enter(id, m1), 1);
        assertEq(_enter(id, m2), 2);
        assertEq(_enter(id, m3), 3);
        assertEq(esc.entryIdOf(id, m1), 1);
        assertEq(esc.entryIdOf(id, m2), 2);
        assertEq(esc.entryIdOf(id, m3), 3);
        assertEq(esc.entryIdOf(id, rando), 0);

        GauntletEscrow.Entry[] memory es = esc.getEntries(id);
        assertEq(es.length, 3);
        assertEq(es[0].maker, m1);
        assertEq(es[1].maker, m2);
        assertEq(es[2].maker, m3);
        assertEq(es[0].content, "content");
        assertEq(es[0].submittedAt, block.timestamp);
        assertFalse(es[0].scored);
        assertFalse(es[0].disqualified);

        GauntletEscrow.Bounty memory b = esc.getBounty(id);
        assertEq(b.entryCount, 3);
        assertEq(b.activeEntryCount, 3);
    }

    function test_P2_EmitsEntrySubmitted() public {
        uint256 id = _create3();
        vm.expectEmit(true, true, false, true, address(esc));
        emit GauntletEscrow.EntrySubmitted(id, 1, m1);
        vm.prank(m1);
        esc.submitEntry(id, "content");
    }

    function test_P2_HostCannotEnter() public {
        uint256 id = _create3();
        vm.expectRevert(GauntletEscrow.HostCannotEnter.selector);
        vm.prank(host);
        esc.submitEntry(id, "x");
    }

    function test_P2_SecondEntrySameMakerReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        vm.expectRevert(GauntletEscrow.AlreadyEntered.selector);
        vm.prank(m1);
        esc.submitEntry(id, "again");
    }

    function test_P2_RevertInvalidContentAndUnknownBounty() public {
        uint256 id = _create3();
        vm.expectRevert(GauntletEscrow.InvalidContent.selector);
        vm.prank(m1);
        esc.submitEntry(id, "");
        vm.expectRevert(abi.encodeWithSelector(GauntletEscrow.UnknownBounty.selector, 99));
        vm.prank(m1);
        esc.submitEntry(99, "x");
    }

    function test_P2_UpdateEntryBeforeDeadlineResetsScore() public {
        uint256 id = _create3();
        _enter(id, m1);
        _score(id, 1, 800);
        assertTrue(esc.getEntry(id, 1).scored);
        skip(1 hours);

        vm.expectEmit(true, true, false, true, address(esc));
        emit GauntletEscrow.EntryUpdated(id, 1, m1);
        vm.prank(m1);
        esc.updateEntry(id, "new content");

        GauntletEscrow.Entry memory e = esc.getEntry(id, 1);
        assertEq(e.content, "new content");
        assertEq(e.score, 0);
        assertFalse(e.scored);
        assertEq(e.submittedAt, block.timestamp);
        assertEq(esc.getBounty(id).entryCount, 1);
    }

    function test_P2_UpdateWithoutEntryReverts() public {
        uint256 id = _create3();
        vm.expectRevert(GauntletEscrow.NoEntry.selector);
        vm.prank(m1);
        esc.updateEntry(id, "x");
    }

    // ======================= P3 =======================
    function test_P3_HostScoreEntryStoresScoreAndEmits() public {
        uint256 id = _create3();
        _enter(id, m1);
        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.EntryScored(id, 1, 777);
        _score(id, 1, 777);
        GauntletEscrow.Entry memory e = esc.getEntry(id, 1);
        assertEq(e.score, 777);
        assertTrue(e.scored);
    }

    function test_P3_ScoreMaxAndZeroAllowed() public {
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _score(id, 1, 1000);
        _score(id, 2, 0);
        assertEq(esc.getEntry(id, 1).score, 1000);
        assertEq(esc.getEntry(id, 2).score, 0);
        assertTrue(esc.getEntry(id, 2).scored);
    }

    function test_P3_ScoreEntriesBatchStoresAndEmits() public {
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _enter(id, m3);
        uint256[] memory ids = _a(1, 2, 3);
        uint16[] memory sc = new uint16[](3);
        sc[0] = 100;
        sc[1] = 200;
        sc[2] = 300;
        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.EntryScored(id, 1, 100);
        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.EntryScored(id, 2, 200);
        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.EntryScored(id, 3, 300);
        vm.prank(host);
        esc.scoreEntries(id, ids, sc);
        for (uint256 i; i < 3; ++i) {
            GauntletEscrow.Entry memory e = esc.getEntry(id, i + 1);
            assertEq(e.score, sc[i]);
            assertTrue(e.scored);
        }
    }

    function test_P3_NonHostScoreReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        vm.expectRevert(GauntletEscrow.NotHost.selector);
        vm.prank(m1);
        esc.scoreEntry(id, 1, 10);
        vm.expectRevert(GauntletEscrow.NotHost.selector);
        vm.prank(rando);
        esc.scoreEntries(id, _a(1), _u16(10));
    }

    function test_P3_ScoreAboveMaxReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        vm.expectRevert(GauntletEscrow.InvalidScore.selector);
        vm.prank(host);
        esc.scoreEntry(id, 1, 1001);
        vm.expectRevert(GauntletEscrow.InvalidScore.selector);
        vm.prank(host);
        esc.scoreEntries(id, _a(1), _u16(1001));
    }

    function test_P3_LengthMismatchReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        vm.expectRevert(GauntletEscrow.LengthMismatch.selector);
        vm.prank(host);
        esc.scoreEntries(id, _a(1, 2), _u16(10));
    }

    function test_P3_UnknownEntryReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        vm.expectRevert(abi.encodeWithSelector(GauntletEscrow.UnknownEntry.selector, id, 2));
        vm.prank(host);
        esc.scoreEntry(id, 2, 10);
        vm.expectRevert(abi.encodeWithSelector(GauntletEscrow.UnknownEntry.selector, id, 0));
        vm.prank(host);
        esc.scoreEntry(id, 0, 10);
    }

    function test_P3_ScoreEntriesIsAtomic() public {
        uint256 id = _create3();
        _enter(id, m1);
        uint16[] memory sc = new uint16[](2);
        sc[0] = 50;
        sc[1] = 60;
        vm.expectRevert(abi.encodeWithSelector(GauntletEscrow.UnknownEntry.selector, id, 9));
        vm.prank(host);
        esc.scoreEntries(id, _a(1, 9), sc);
        assertFalse(esc.getEntry(id, 1).scored);
    }

    // ======================= P9 =======================
    function test_P9_SubmitAtDeadlineReverts() public {
        uint256 id = _create3();
        uint64 dl = esc.getBounty(id).deadline;
        vm.warp(dl);
        vm.expectRevert(GauntletEscrow.DeadlinePassed.selector);
        vm.prank(m1);
        esc.submitEntry(id, "late");
    }

    function test_P9_SubmitOneSecondBeforeDeadlineSucceeds() public {
        uint256 id = _create3();
        uint64 dl = esc.getBounty(id).deadline;
        vm.warp(dl - 1);
        assertEq(_enter(id, m1), 1);
    }

    function test_P9_SubmitWellAfterDeadlineReverts() public {
        uint256 id = _create3();
        vm.warp(esc.getBounty(id).deadline + 30 days);
        vm.expectRevert(GauntletEscrow.DeadlinePassed.selector);
        vm.prank(m1);
        esc.submitEntry(id, "late");
    }

    function test_P9_UpdateAfterDeadlineReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        _warpToDeadline(id);
        vm.expectRevert(GauntletEscrow.DeadlinePassed.selector);
        vm.prank(m1);
        esc.updateEntry(id, "late edit");
    }

    function test_P9_ScoreEntryAfterFinalizeReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        _warpToDeadline(id);
        _finalize(id, _a(1));
        vm.expectRevert(GauntletEscrow.BountyNotOpen.selector);
        vm.prank(host);
        esc.scoreEntry(id, 1, 5);
        vm.expectRevert(GauntletEscrow.BountyNotOpen.selector);
        vm.prank(host);
        esc.scoreEntries(id, _a(1), _u16(5));
    }

    function test_P9_ScoreStillAllowedAfterDeadlineBeforeSettlement() public {
        uint256 id = _create3();
        _enter(id, m1);
        _warpToDeadline(id);
        _score(id, 1, 42);
        assertEq(esc.getEntry(id, 1).score, 42);
    }

    function _u16(uint16 x) internal pure returns (uint16[] memory r) {
        r = new uint16[](1);
        r[0] = x;
    }
}
