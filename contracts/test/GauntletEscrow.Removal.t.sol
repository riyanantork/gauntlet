// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {console2} from "forge-std/Test.sol";
import {GauntletEscrow} from "../GauntletEscrow.sol";
import {GauntletEscrowTestBase} from "./GauntletEscrow.Base.t.sol";

/// R1..R6: disqualification (removal) behaviour, active-entry cap, swap-and-pop settlement correctness
contract GauntletEscrowRemovalTest is GauntletEscrowTestBase {
    function _maker(uint256 i) internal pure returns (address) {
        return address(uint160(0x10000 + i));
    }

    function _fill(uint256 id, uint256 n) internal {
        for (uint256 i = 1; i <= n; ++i) {
            vm.prank(_maker(i));
            esc.submitEntry(id, "c");
        }
    }

    // ======================= R1 =======================
    function test_R1_ActiveCapFreedByRemoval() public {
        uint256 id = _create3();
        _fill(id, 100);
        assertEq(esc.getBounty(id).activeEntryCount, 100);
        assertEq(esc.MAX_ACTIVE_ENTRIES(), 100);

        vm.expectRevert(GauntletEscrow.EntryLimitReached.selector);
        vm.prank(_maker(101));
        esc.submitEntry(id, "c");

        vm.expectEmit(true, false, true, true, address(esc));
        emit GauntletEscrow.EntryDisqualified(id, 7, _maker(7));
        _dq(id, 7);
        assertEq(esc.getBounty(id).activeEntryCount, 99);

        vm.prank(_maker(101));
        uint256 eid = esc.submitEntry(id, "c");
        assertEq(eid, 101);
        GauntletEscrow.Bounty memory b = esc.getBounty(id);
        assertEq(b.activeEntryCount, 100);
        assertEq(b.entryCount, 101);

        // full again
        vm.expectRevert(GauntletEscrow.EntryLimitReached.selector);
        vm.prank(_maker(102));
        esc.submitEntry(id, "c");
    }

    // ======================= R2 =======================
    function test_R2_NoLifetimeCap_300RemoveAndResubmitCycles() public {
        uint256 id = _create3();
        _fill(id, 100);
        for (uint256 i = 1; i <= 300; ++i) {
            _dq(id, i); // remove the oldest active entry
            vm.prank(_maker(1000 + i));
            uint256 eid = esc.submitEntry(id, "c");
            assertEq(eid, 100 + i, "monotonic ids");
        }
        GauntletEscrow.Bounty memory b = esc.getBounty(id);
        assertEq(b.entryCount, 400);
        assertEq(b.activeEntryCount, 100);
        assertTrue(b.entryCount > 250);

        // fresh-key makers via vm.addr also work well past 250 total
        for (uint256 i = 1; i <= 20; ++i) {
            _dq(id, 300 + i);
            vm.prank(vm.addr(50_000 + i));
            esc.submitEntry(id, "c");
        }
        b = esc.getBounty(id);
        assertEq(b.entryCount, 420);
        assertEq(b.activeEntryCount, 100);

        // count of non-disqualified entries via getEntries equals activeEntryCount
        GauntletEscrow.Entry[] memory es = esc.getEntries(id);
        assertEq(es.length, 420);
        uint256 active;
        for (uint256 i; i < es.length; ++i) {
            if (!es[i].disqualified) ++active;
        }
        assertEq(active, 100);
    }

    // ======================= R3 =======================
    function test_R3_RemovedMakerCannotResubmitOrUpdate() public {
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _dq(id, 1);

        vm.expectRevert(GauntletEscrow.AlreadyEntered.selector);
        vm.prank(m1);
        esc.submitEntry(id, "again");

        vm.expectRevert(GauntletEscrow.EntryIsDisqualified.selector);
        vm.prank(m1);
        esc.updateEntry(id, "edit");
        assertEq(esc.entryIdOf(id, m1), 1);
    }

    function test_R3_ScoreRemovedEntryReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        _dq(id, 1);
        vm.expectRevert(GauntletEscrow.EntryIsDisqualified.selector);
        vm.prank(host);
        esc.scoreEntry(id, 1, 10);
        vm.expectRevert(GauntletEscrow.EntryIsDisqualified.selector);
        vm.prank(host);
        esc.scoreEntries(id, _a(1), _u16(10));
    }

    function test_R3_RemoveAfterDeadlineReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        _warpToDeadline(id);
        vm.expectRevert(GauntletEscrow.DeadlinePassed.selector);
        _dq(id, 1);
    }

    function test_R3_RemoveByNonHostReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        vm.expectRevert(GauntletEscrow.NotHost.selector);
        vm.prank(m1);
        esc.disqualifyEntry(id, 1);
        vm.expectRevert(GauntletEscrow.NotHost.selector);
        vm.prank(rando);
        esc.disqualifyEntry(id, 1);
    }

    function test_R3_RemoveTwiceReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        _dq(id, 1);
        vm.expectRevert(GauntletEscrow.EntryIsDisqualified.selector);
        _dq(id, 1);
        assertEq(esc.getBounty(id).activeEntryCount, 0);
    }

    function test_R3_RemoveUnknownIdReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        vm.expectRevert(abi.encodeWithSelector(GauntletEscrow.UnknownEntry.selector, id, 2));
        _dq(id, 2);
        vm.expectRevert(abi.encodeWithSelector(GauntletEscrow.UnknownEntry.selector, id, 0));
        _dq(id, 0);
    }

    function test_R3_RemovedEntryStillReadable() public {
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _dq(id, 1);
        GauntletEscrow.Entry memory e = esc.getEntry(id, 1);
        assertTrue(e.disqualified);
        assertEq(e.maker, m1);
        assertEq(e.content, "content");
        GauntletEscrow.Entry[] memory es = esc.getEntries(id);
        assertEq(es.length, 2);
        assertTrue(es[0].disqualified);
        assertFalse(es[1].disqualified);
    }

    // ======================= R4 =======================
    function _sixTied(uint16 score) internal returns (uint256 id) {
        id = _create3();
        address[6] memory ms = [m1, m2, m3, m4, m5, m6];
        for (uint256 i; i < 6; ++i) {
            _enter(id, ms[i]);
            _score(id, i + 1, score);
        }
        _dq(id, 2);
        _dq(id, 4);
    }

    function test_R4_SettleExpired_TiesPickLowestRemainingIds() public {
        uint256 id = _sixTied(700);
        _warpToGrace(id);
        vm.prank(rando);
        esc.settleExpired(id);
        GauntletEscrow.Payout[] memory p = esc.getPayouts(id);
        assertEq(p.length, 3);
        assertEq(p[0].entryId, 1);
        assertEq(p[1].entryId, 3);
        assertEq(p[2].entryId, 5);
        assertEq(_bal(m1), 500e6);
        assertEq(_bal(m3), 300e6);
        assertEq(_bal(m5), 200e6);
        assertEq(_bal(m2) + _bal(m4) + _bal(m6), 0);
        assertEq(_bal(address(esc)), 0);
    }

    function test_R4_SettleExpired_UnscoredTiesAlsoLowestIds() public {
        uint256 id = _create3();
        address[6] memory ms = [m1, m2, m3, m4, m5, m6];
        for (uint256 i; i < 6; ++i) {
            _enter(id, ms[i]);
        }
        _dq(id, 2);
        _dq(id, 4);
        _warpToGrace(id);
        esc.settleExpired(id);
        GauntletEscrow.Payout[] memory p = esc.getPayouts(id);
        assertEq(p[0].entryId, 1);
        assertEq(p[1].entryId, 3);
        assertEq(p[2].entryId, 5);
    }

    function test_R4_Finalize_TiesPickLowestRemainingIds() public {
        uint256 id = _sixTied(700);
        _warpToDeadline(id);
        _finalize(id, _a(1, 3, 5));
        GauntletEscrow.Payout[] memory p = esc.getPayouts(id);
        assertEq(p[0].entryId, 1);
        assertEq(p[1].entryId, 3);
        assertEq(p[2].entryId, 5);
        assertEq(_bal(m1), 500e6);
        assertEq(_bal(m3), 300e6);
        assertEq(_bal(m5), 200e6);
        assertEq(_bal(address(esc)), 0);
    }

    function test_R4_Finalize_SkippingLowerIdTieReverts() public {
        uint256 id = _sixTied(700);
        _warpToDeadline(id);
        vm.expectRevert(GauntletEscrow.HigherScoreOmitted.selector);
        _finalize(id, _a(1, 3, 6));
        vm.expectRevert(GauntletEscrow.InvalidRanking.selector);
        _finalize(id, _a(3, 1, 5));
    }

    function test_R4_Finalize_RemovedEntryListedReverts() public {
        uint256 id = _sixTied(700);
        _warpToDeadline(id);
        vm.expectRevert(GauntletEscrow.InvalidWinner.selector);
        _finalize(id, _a(1, 2, 3));
        vm.expectRevert(GauntletEscrow.InvalidWinner.selector);
        _finalize(id, _a(1, 3, 4));
        vm.expectRevert(GauntletEscrow.InvalidWinner.selector);
        _finalize(id, _a(2, 3, 5));
    }

    function _mixed() internal returns (uint256 id) {
        id = _create3();
        address[6] memory ms = [m1, m2, m3, m4, m5, m6];
        uint16[6] memory sc = [uint16(100), 1000, 900, 800, 900, 700];
        for (uint256 i; i < 6; ++i) {
            _enter(id, ms[i]);
            _score(id, i + 1, sc[i]);
        }
        _dq(id, 2); // highest scorer removed
    }

    function test_R4_MixedScores_RemovedHighestNeverPaid_SettleExpired() public {
        uint256 id = _mixed();
        _warpToGrace(id);
        esc.settleExpired(id);
        GauntletEscrow.Payout[] memory p = esc.getPayouts(id);
        assertEq(p[0].entryId, 3); // 900, lower id than 5
        assertEq(p[1].entryId, 5);
        assertEq(p[2].entryId, 4); // 800
        assertEq(_bal(m3), 500e6);
        assertEq(_bal(m5), 300e6);
        assertEq(_bal(m4), 200e6);
        assertEq(_bal(m2), 0);
        assertEq(esc.pendingWithdrawals(m2), 0);
        assertEq(_bal(address(esc)), 0);
    }

    function test_R4_MixedScores_RemovedHighestNeverPaid_Finalize() public {
        uint256 id = _mixed();
        _warpToDeadline(id);
        vm.expectRevert(GauntletEscrow.InvalidWinner.selector);
        _finalize(id, _a(2, 3, 5));
        vm.expectRevert(GauntletEscrow.InvalidRanking.selector);
        _finalize(id, _a(5, 3, 4));
        _finalize(id, _a(3, 5, 4));
        assertEq(_bal(m3), 500e6);
        assertEq(_bal(m5), 300e6);
        assertEq(_bal(m4), 200e6);
        assertEq(_bal(m2), 0);
        assertEq(_bal(address(esc)), 0);
    }

    function test_R4_WinnerCountUsesActiveNotTotalEntries() public {
        // 3 places, 4 entries, 2 removed -> only 2 winners, unclaimed place refunded
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _enter(id, m3);
        _enter(id, m4);
        _dq(id, 1);
        _dq(id, 3);
        uint256 hostBefore = _bal(host);
        _warpToDeadline(id);
        vm.expectRevert(GauntletEscrow.InvalidWinnerCount.selector);
        _finalize(id, _a(2, 4, 1));
        _finalize(id, _a(2, 4));
        assertEq(_bal(m2), 500e6);
        assertEq(_bal(m4), 300e6);
        assertEq(_bal(host) - hostBefore, 200e6);
    }

    function test_R4_AllRemoved_SettlesAsRefunded() public {
        uint256 id = _create3();
        _enter(id, m1);
        _dq(id, 1);
        uint256 hostBefore = _bal(host);
        _warpToGrace(id);
        esc.settleExpired(id);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Refunded));
        assertEq(_bal(host) - hostBefore, PRIZE);
        assertEq(_bal(m1), 0);
    }

    // ======================= R5 =======================
    function _bigBounty() internal returns (uint256 id) {
        uint16[] memory bps = new uint16[](10);
        for (uint256 i; i < 10; ++i) {
            bps[i] = 1000;
        }
        id = _create(PRIZE, bps);
        _fill(id, 100);
        // remove 60 scattered entries (swap-and-pop scrambles order), refill with 60 new
        for (uint256 i = 1; i <= 60; ++i) {
            _dq(id, _scatter(i));
        }
        for (uint256 i = 101; i <= 160; ++i) {
            vm.prank(_maker(i));
            esc.submitEntry(id, "c");
        }
        // scores with plenty of ties
        for (uint256 i = 1; i <= 160; ++i) {
            if (!esc.getEntry(id, i).disqualified) _score(id, i, uint16((i * 37) % 11));
        }
        assertEq(esc.getBounty(id).activeEntryCount, 100);
        assertEq(esc.getBounty(id).entryCount, 160);
    }

    /// ids 1,2,..: removes 1..100 stepping by prime stride so removals are non-sequential (distinct for i<=60)
    function _scatter(uint256 i) internal pure returns (uint256) {
        return ((i * 7) % 101) == 0 ? 101 : ((i * 7) % 101); // 7 is coprime to 101; i<=60 gives distinct values in 1..100
    }

    /// Computes the correct top-10 ranking from on-chain data (score desc, id asc).
    function _top10(uint256 id) internal view returns (uint256[] memory out) {
        GauntletEscrow.Entry[] memory es = esc.getEntries(id);
        out = new uint256[](10);
        bool[] memory used = new bool[](es.length);
        for (uint256 r; r < 10; ++r) {
            uint256 best = type(uint256).max;
            for (uint256 i; i < es.length; ++i) {
                if (used[i] || es[i].disqualified) continue;
                if (best == type(uint256).max || es[i].score > es[best].score) best = i;
            }
            used[best] = true;
            out[r] = best + 1;
        }
    }

    function test_R5_GasFinalizeAndSettleExpiredWith100ActiveAfterManyRemovals() public {
        uint256 idA = _bigBounty();
        uint256 idB = _bigBounty();
        uint256[] memory topA = _top10(idA);
        uint256[] memory topB = _top10(idB);
        _warpToGrace(idA); // past both deadlines/grace? idB created at same time -> same deadline

        uint256 g = gasleft();
        vm.prank(host);
        esc.finalize(idA, topA);
        uint256 usedFinalize = g - gasleft();

        g = gasleft();
        vm.prank(rando);
        esc.settleExpired(idB);
        uint256 usedSettle = g - gasleft();

        console2.log("finalize gas (100 active, 10 places):", usedFinalize);
        console2.log("settleExpired gas (100 active, 10 places):", usedSettle);

        // both paths must agree with the independently computed ranking
        GauntletEscrow.Payout[] memory pa = esc.getPayouts(idA);
        GauntletEscrow.Payout[] memory pb = esc.getPayouts(idB);
        assertEq(pa.length, 10);
        assertEq(pb.length, 10);
        for (uint256 i; i < 10; ++i) {
            assertEq(pa[i].entryId, topB[i]);
            assertEq(pb[i].entryId, topB[i]);
            assertEq(pa[i].entryId, topA[i]);
        }
        assertEq(_bal(address(esc)), 0);
        assertTrue(usedFinalize < 30_000_000 && usedSettle < 30_000_000);
    }

    // ======================= R6 =======================
    function test_R6_EntryNeedsNoDepositOrFee() public {
        vm.prank(owner);
        esc.setFee(250, treasury);
        uint256 id = _create3();
        uint256 before = _bal(m1);
        assertEq(before, 0);
        uint256 treasuryBefore = _bal(treasury);
        uint256 escBefore = _bal(address(esc));
        _enter(id, m1); // m1 holds 0 USDC and has given no allowance
        assertEq(_bal(m1), before);
        assertEq(_bal(treasury), treasuryBefore);
        assertEq(_bal(address(esc)), escBefore);
    }

    function test_R6_FundedMakerBalanceUnchangedBySubmitAndUpdate() public {
        uint256 id = _create3();
        usdc.mint(m1, 50e6);
        _enter(id, m1);
        assertEq(_bal(m1), 50e6);
        vm.prank(m1);
        esc.updateEntry(id, "v2");
        assertEq(_bal(m1), 50e6);
    }

    function _u16(uint16 x) internal pure returns (uint16[] memory r) {
        r = new uint16[](1);
        r[0] = x;
    }
}
