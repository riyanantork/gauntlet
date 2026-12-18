// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {GauntletEscrow} from "../GauntletEscrow.sol";
import {GauntletEscrowTestBase} from "./GauntletEscrow.Base.t.sol";

/// P6 (cancel), P7 (expired settle), P8 (double claim / deferred payout)
contract GauntletEscrowSettleTest is GauntletEscrowTestBase {
    // ======================= P6 =======================
    function test_P6_CancelFee0_HostMadeWhole() public {
        uint256 pre = _bal(host);
        uint256 id = _create3();
        assertEq(_bal(host), pre - PRIZE);

        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.BountyCancelled(id);
        vm.prank(host);
        esc.cancelBounty(id);

        assertEq(_bal(host), pre, "host made whole");
        assertEq(_bal(address(esc)), 0);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Cancelled));
    }

    /// Fee is NON-REFUNDABLE: host gets the prize back, treasury keeps the 25e6 fee.
    function test_P6_CancelFee250_FeeIsNonRefundable() public {
        vm.prank(owner);
        esc.setFee(250, treasury);
        uint256 pre = _bal(host);
        uint256 id = _create3();
        uint256 fee = 25e6;
        assertEq(_bal(host), pre - PRIZE - fee);
        vm.prank(host);
        esc.cancelBounty(id);
        assertEq(_bal(host), pre - fee, "prize refunded, fee not");
        assertEq(_bal(treasury), fee, "fee stays with treasury");
        assertEq(_bal(address(esc)), 0);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Cancelled));
    }

    function test_P6_CancelRevertsHasEntries() public {
        uint256 id = _create3();
        _enter(id, m1);
        vm.expectRevert(GauntletEscrow.HasEntries.selector);
        vm.prank(host);
        esc.cancelBounty(id);
        assertEq(_bal(address(esc)), PRIZE);
    }

    /// Updated for new behavior: cancel only reverts when activeEntryCount != 0, so cancelling after the
    /// sole entry was disqualified now SUCCEEDS (previously reverted HasEntries because entryCount != 0).
    function test_P6_CancelSucceedsAfterSoleEntryDisqualified() public {
        uint256 pre = _bal(host);
        uint256 id = _create3();
        uint256 e = _enter(id, m1);
        _dq(id, e);
        vm.prank(host);
        esc.cancelBounty(id);
        assertEq(_bal(host), pre);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Cancelled));
    }

    function test_P6_CancelNonHostReverts() public {
        uint256 id = _create3();
        vm.expectRevert(GauntletEscrow.NotHost.selector);
        vm.prank(rando);
        esc.cancelBounty(id);
    }

    function test_P6_CancelTwiceRevertsBountyNotOpen() public {
        uint256 id = _create3();
        vm.prank(host);
        esc.cancelBounty(id);
        vm.expectRevert(GauntletEscrow.BountyNotOpen.selector);
        vm.prank(host);
        esc.cancelBounty(id);
    }

    function test_P6_CancelledBountyRejectsEntries() public {
        uint256 id = _create3();
        vm.prank(host);
        esc.cancelBounty(id);
        vm.expectRevert(GauntletEscrow.BountyNotOpen.selector);
        vm.prank(m1);
        esc.submitEntry(id, "x");
    }

    // ======================= P7 =======================
    function test_P7_SettleExpired_GraceBoundary() public {
        uint256 id = _create3();
        _enter(id, m1);
        uint256 dl = esc.getBounty(id).deadline;
        vm.warp(dl); // deadline reached but no grace
        vm.expectRevert(GauntletEscrow.GraceNotElapsed.selector);
        esc.settleExpired(id);
        vm.warp(dl + 14 days - 1);
        vm.expectRevert(GauntletEscrow.GraceNotElapsed.selector);
        vm.prank(rando);
        esc.settleExpired(id);
        vm.warp(dl + 14 days);
        vm.prank(rando);
        esc.settleExpired(id);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Finalized));
    }

    function test_P7_SettleExpired_TiesLowerIdAndUnscoredAsZero() public {
        uint256 id = _create3();
        _enter(id, m1); // unscored -> 0
        _enter(id, m2);
        _enter(id, m3);
        _enter(id, m4); // unscored -> 0
        _score(id, 2, 500);
        _score(id, 3, 500);
        uint256 hostBefore = _bal(host);
        _warpToGrace(id);

        vm.expectEmit(true, true, false, true, address(esc));
        emit GauntletEscrow.PrizePaid(id, 1, m2, 2, 500e6);
        vm.prank(rando);
        esc.settleExpired(id);

        assertEq(_bal(m2), 500e6);
        assertEq(_bal(m3), 300e6);
        assertEq(_bal(m1), 200e6); // unscored tie at 0 -> lower id (1) beats 4
        assertEq(_bal(m4), 0);
        assertEq(_bal(host), hostBefore);
        assertEq(_bal(address(esc)), 0);
        assertEq(_bal(rando), 0);
    }

    function test_P7_SettleExpired_ScoredOneBeatsUnscored() public {
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _enter(id, m3);
        _enter(id, m4);
        _score(id, 2, 1);
        _score(id, 4, 500);
        _warpToGrace(id);
        vm.prank(rando);
        esc.settleExpired(id);
        GauntletEscrow.Payout[] memory p = esc.getPayouts(id);
        assertEq(p.length, 3);
        assertEq(p[0].entryId, 4);
        assertEq(p[1].entryId, 2);
        assertEq(p[2].entryId, 1);
        assertEq(_bal(m4), 500e6);
        assertEq(_bal(m2), 300e6);
        assertEq(_bal(m1), 200e6);
        assertEq(_bal(m3), 0);
    }

    function test_P7_SettleExpired_FewerEntriesRefundsUnpaidPlacesToHost() public {
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _score(id, 1, 10);
        _score(id, 2, 20);
        uint256 hostBefore = _bal(host);
        _warpToGrace(id);
        esc.settleExpired(id);
        assertEq(_bal(m2), 500e6);
        assertEq(_bal(m1), 300e6);
        assertEq(_bal(host) - hostBefore, 200e6);
        assertEq(_bal(address(esc)), 0);
    }

    function test_P7_SettleExpired_IndivisiblePrizeDustToHost() public {
        uint256 prize = 1_000_003;
        uint256 id = _create(prize, _bps3());
        _enter(id, m1);
        _enter(id, m2);
        _enter(id, m3);
        _score(id, 1, 3);
        _score(id, 2, 2);
        _score(id, 3, 1);
        uint256 hostBefore = _bal(host);
        _warpToGrace(id);
        esc.settleExpired(id);
        assertEq(_bal(m1), 500_001);
        assertEq(_bal(m2), 300_000);
        assertEq(_bal(m3), 200_000);
        assertEq(_bal(host) - hostBefore, 2);
        assertEq(_bal(address(esc)), 0);
    }

    function test_P7_SettleExpired_NoEntriesRefundsFullPrize() public {
        uint256 id = _create3();
        uint256 hostBefore = _bal(host);
        _warpToGrace(id);
        vm.prank(rando);
        esc.settleExpired(id);
        assertEq(_bal(host) - hostBefore, PRIZE);
        assertEq(_bal(address(esc)), 0);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Refunded));
        assertEq(esc.getPayouts(id).length, 0);
    }

    function test_P7_SettleExpired_AfterHostFinalizedReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        _warpToDeadline(id);
        _finalize(id, _a(1));
        _warpToGrace(id);
        vm.expectRevert(GauntletEscrow.BountyNotOpen.selector);
        esc.settleExpired(id);
    }

    function test_P7_SettleExpired_Fee250_OnlyPrizeInEscrowDistributed() public {
        vm.prank(owner);
        esc.setFee(250, treasury);
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _enter(id, m3);
        _score(id, 3, 900);
        _score(id, 1, 800);
        _score(id, 2, 700);
        _warpToGrace(id);
        esc.settleExpired(id);
        assertEq(_bal(m3), 500e6);
        assertEq(_bal(m1), 300e6);
        assertEq(_bal(m2), 200e6);
        assertEq(_bal(treasury), 25e6);
        assertEq(_bal(address(esc)), 0);
    }

    // ======================= P8 =======================
    function test_P8a_FinalizeTwiceRevertsAndNothingChanges() public {
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _score(id, 1, 5);
        _score(id, 2, 9);
        _warpToDeadline(id);
        _finalize(id, _a(2, 1));
        uint256 plen = esc.getPayouts(id).length;
        uint256 escBal = _bal(address(esc));
        uint256 m2Bal = _bal(m2);

        vm.expectRevert(GauntletEscrow.BountyNotOpen.selector);
        _finalize(id, _a(2, 1));

        assertEq(esc.getPayouts(id).length, plen);
        assertEq(_bal(address(esc)), escBal);
        assertEq(_bal(m2), m2Bal);
    }

    function test_P8a_SettleExpiredAfterFinalizeRevertsAndNothingChanges() public {
        uint256 id = _create3();
        _enter(id, m1);
        _warpToDeadline(id);
        _finalize(id, _a(1));
        uint256 plen = esc.getPayouts(id).length;
        uint256 escBal = _bal(address(esc));
        uint256 m1Bal = _bal(m1);
        _warpToGrace(id);
        vm.expectRevert(GauntletEscrow.BountyNotOpen.selector);
        esc.settleExpired(id);
        assertEq(esc.getPayouts(id).length, plen);
        assertEq(_bal(address(esc)), escBal);
        assertEq(_bal(m1), m1Bal);
    }

    function test_P8a_FinalizeAfterSettleExpiredReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        _warpToGrace(id);
        esc.settleExpired(id);
        vm.expectRevert(GauntletEscrow.BountyNotOpen.selector);
        _finalize(id, _a(1));
    }

    function test_P8b_BlockedWinnerDeferredThenClaimedExactlyOnce() public {
        uint256 id = _create(PRIZE, _bps1());
        _enter(id, m1);
        _warpToDeadline(id);
        usdc.setBlocked(m1, true);

        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.PayoutDeferred(m1, PRIZE);
        _finalize(id, _a(1));

        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Finalized));
        assertEq(esc.pendingWithdrawals(m1), PRIZE);
        assertEq(_bal(m1), 0);
        assertEq(_bal(address(esc)), PRIZE);
        assertEq(esc.getPayouts(id)[0].amount, PRIZE);

        // claim while still blocked: transfer fails -> revert, credit preserved
        vm.prank(m1);
        vm.expectRevert();
        esc.claim();
        assertEq(esc.pendingWithdrawals(m1), PRIZE);
        assertEq(_bal(address(esc)), PRIZE);

        usdc.setBlocked(m1, false);
        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.Claimed(m1, PRIZE);
        vm.prank(m1);
        esc.claim();
        assertEq(_bal(m1), PRIZE);
        assertEq(esc.pendingWithdrawals(m1), 0);
        assertEq(_bal(address(esc)), 0);

        vm.expectRevert(GauntletEscrow.NothingToClaim.selector);
        vm.prank(m1);
        esc.claim();
        assertEq(_bal(m1), PRIZE);
    }

    function test_P8b_BlockedWinnerDoesNotBlockOthers() public {
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _enter(id, m3);
        _score(id, 1, 30);
        _score(id, 2, 20);
        _score(id, 3, 10);
        _warpToDeadline(id);
        usdc.setBlocked(m2, true);
        _finalize(id, _a(1, 2, 3));
        assertEq(_bal(m1), 500e6);
        assertEq(_bal(m3), 200e6);
        assertEq(_bal(m2), 0);
        assertEq(esc.pendingWithdrawals(m2), 300e6);
        assertEq(_bal(address(esc)), 300e6);
    }

    function test_P8b_BlockedHostRefundDeferred() public {
        uint256 id = _create3();
        usdc.setBlocked(host, true);
        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.PayoutDeferred(host, PRIZE);
        vm.prank(host);
        esc.cancelBounty(id);
        assertEq(esc.pendingWithdrawals(host), PRIZE);
        usdc.setBlocked(host, false);
        uint256 before = _bal(host);
        vm.prank(host);
        esc.claim();
        assertEq(_bal(host) - before, PRIZE);
    }

    function test_P8b_ClaimWithNoCreditReverts() public {
        vm.expectRevert(GauntletEscrow.NothingToClaim.selector);
        vm.prank(rando);
        esc.claim();
    }
}
