// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {GauntletEscrow} from "../GauntletEscrow.sol";
import {GauntletEscrowTestBase} from "./GauntletEscrow.Base.t.sol";

/// P4 (single winner finalize), P5 (split finalize + bad rankings)
contract GauntletEscrowFinalizeTest is GauntletEscrowTestBase {
    // ======================= P4 =======================
    function test_P4_FinalizeSingleWinnerGetsFullPrize() public {
        uint256 id = _create(PRIZE, _bps1());
        _enter(id, m1);
        _enter(id, m2);
        _enter(id, m3);
        _score(id, 1, 300);
        _score(id, 2, 900);
        _score(id, 3, 500);
        uint256 hostBefore = _bal(host);
        _warpToDeadline(id);

        vm.expectEmit(true, true, false, true, address(esc));
        emit GauntletEscrow.PrizePaid(id, 1, m2, 2, PRIZE);
        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.BountyFinalized(id, PRIZE, 0);
        _finalize(id, _a(2));

        assertEq(_bal(m2), PRIZE);
        assertEq(_bal(m1), 0);
        assertEq(_bal(m3), 0);
        assertEq(_bal(address(esc)), 0);
        assertEq(_bal(host), hostBefore);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Finalized));

        GauntletEscrow.Payout[] memory p = esc.getPayouts(id);
        assertEq(p.length, 1);
        assertEq(p[0].entryId, 2);
        assertEq(p[0].maker, m2);
        assertEq(p[0].amount, PRIZE);
        assertEq(esc.pendingWithdrawals(m2), 0);
    }

    function test_P4_FinalizeSingleWinnerWrongTopReverts() public {
        uint256 id = _create(PRIZE, _bps1());
        _enter(id, m1);
        _enter(id, m2);
        _score(id, 1, 300);
        _score(id, 2, 900);
        _warpToDeadline(id);
        vm.expectRevert(GauntletEscrow.HigherScoreOmitted.selector);
        _finalize(id, _a(1));
    }

    function test_P4_FinalizeAtExactDeadlineAllowed() public {
        uint256 id = _create(PRIZE, _bps1());
        _enter(id, m1);
        _warpToDeadline(id); // timestamp == deadline
        _finalize(id, _a(1));
        assertEq(_bal(m1), PRIZE);
    }

    // ======================= P5 =======================
    function test_P5_SplitIndivisiblePrizeThreeWinners() public {
        uint256 prize = 1_000_003;
        uint256 id = _create(prize, _bps3());
        _enter(id, m1);
        _enter(id, m2);
        _enter(id, m3);
        _score(id, 1, 100);
        _score(id, 2, 300);
        _score(id, 3, 200);
        uint256 hostBefore = _bal(host);
        _warpToDeadline(id);
        _finalize(id, _a(2, 3, 1));

        // floor(1_000_003 * bps / 10_000)
        assertEq(_bal(m2), 500_001);
        assertEq(_bal(m3), 300_000);
        assertEq(_bal(m1), 200_000);
        assertEq(_bal(m2), (prize * 5000) / 10_000);
        assertEq(_bal(m3), (prize * 3000) / 10_000);
        assertEq(_bal(m1), (prize * 2000) / 10_000);
        uint256 paid = _bal(m1) + _bal(m2) + _bal(m3);
        assertEq(paid, 1_000_001);
        assertEq(_bal(host) - hostBefore, 2, "host dust refund");
        assertEq(_bal(address(esc)), 0);
        assertEq(paid + (_bal(host) - hostBefore), prize, "sum of transfers == prize");

        GauntletEscrow.Payout[] memory p = esc.getPayouts(id);
        assertEq(p.length, 3);
        assertEq(p[0].amount, 500_001);
        assertEq(p[1].amount, 300_000);
        assertEq(p[2].amount, 200_000);
        assertEq(p[0].entryId, 2);
        assertEq(p[1].entryId, 3);
        assertEq(p[2].entryId, 1);
    }

    function test_P5_SplitFivePlacesFiveEntries() public {
        uint256 prize = 1_234_567;
        uint256 id = _create(prize, _bps5());
        address[5] memory ms = [m1, m2, m3, m4, m5];
        for (uint256 i; i < 5; ++i) {
            _enter(id, ms[i]);
        }
        // scores: e1=500, e2=900, e3=100, e4=700, e5=300 -> ranking 2,4,1,5,3
        _score(id, 1, 500);
        _score(id, 2, 900);
        _score(id, 3, 100);
        _score(id, 4, 700);
        _score(id, 5, 300);
        uint256 hostBefore = _bal(host);
        _warpToDeadline(id);
        _finalize(id, _a(2, 4, 1, 5, 3));

        assertEq(_bal(m2), 432_098);
        assertEq(_bal(m4), 308_641);
        assertEq(_bal(m1), 246_913);
        assertEq(_bal(m5), 148_148);
        assertEq(_bal(m3), 98_765);
        uint256 paid = 432_098 + 308_641 + 246_913 + 148_148 + 98_765;
        assertEq(paid, 1_234_565);
        assertEq(_bal(host) - hostBefore, 2, "host dust");
        assertEq(_bal(address(esc)), 0);
        assertEq(paid + 2, prize);
        assertEq(esc.getPayouts(id).length, 5);
    }

    function test_P5_FewerEntriesThanPlacesRefundsUnclaimedToHost() public {
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _score(id, 1, 400);
        _score(id, 2, 800);
        uint256 hostBefore = _bal(host);
        _warpToDeadline(id);

        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.BountyFinalized(id, 800e6, 200e6);
        _finalize(id, _a(2, 1));

        assertEq(_bal(m2), 500e6);
        assertEq(_bal(m1), 300e6);
        assertEq(_bal(host) - hostBefore, 200e6);
        assertEq(_bal(address(esc)), 0);
        assertEq(esc.getPayouts(id).length, 2);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Finalized));
    }

    function test_P5_FinalizeWithNoEntriesRefundsAll() public {
        uint256 id = _create3();
        uint256 hostBefore = _bal(host);
        _warpToDeadline(id);
        _finalize(id, new uint256[](0));
        assertEq(_bal(host) - hostBefore, PRIZE);
        assertEq(_bal(address(esc)), 0);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Refunded));
    }

    function _bad() internal returns (uint256 id) {
        id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _enter(id, m3);
        _enter(id, m4);
        _score(id, 1, 100);
        _score(id, 2, 400);
        _score(id, 3, 300);
        _score(id, 4, 200);
        _warpToDeadline(id);
    }

    function test_P5_BadRanking_WrongOrderReverts() public {
        uint256 id = _bad();
        vm.expectRevert(GauntletEscrow.InvalidRanking.selector);
        _finalize(id, _a(3, 2, 4));
    }

    function test_P5_BadRanking_DuplicateWinnerReverts() public {
        uint256 id = _bad();
        vm.expectRevert(GauntletEscrow.DuplicateWinner.selector);
        _finalize(id, _a(2, 2, 4));
    }

    function test_P5_BadRanking_OmittedHigherScorerReverts() public {
        uint256 id = _bad();
        vm.expectRevert(GauntletEscrow.HigherScoreOmitted.selector);
        _finalize(id, _a(2, 3, 1)); // entry 4 (score 200) beats entry 1 (score 100)
    }

    function test_P5_BadRanking_WrongCountReverts() public {
        uint256 id = _bad();
        vm.expectRevert(GauntletEscrow.InvalidWinnerCount.selector);
        _finalize(id, _a(2, 3));
        vm.expectRevert(GauntletEscrow.InvalidWinnerCount.selector);
        _finalize(id, new uint256[](0));
        uint256[] memory four = new uint256[](4);
        vm.expectRevert(GauntletEscrow.InvalidWinnerCount.selector);
        _finalize(id, four);
    }

    function test_P5_BadRanking_UnknownEntryReverts() public {
        uint256 id = _bad();
        vm.expectRevert(abi.encodeWithSelector(GauntletEscrow.UnknownEntry.selector, id, 9));
        _finalize(id, _a(2, 3, 9));
    }

    function test_P5_BadRanking_BeforeDeadlineReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        vm.warp(esc.getBounty(id).deadline - 1);
        vm.expectRevert(GauntletEscrow.DeadlineNotReached.selector);
        _finalize(id, _a(1));
    }

    function test_P5_BadRanking_NonHostReverts() public {
        uint256 id = _bad();
        vm.expectRevert(GauntletEscrow.NotHost.selector);
        vm.prank(rando);
        esc.finalize(id, _a(2, 3, 4));
    }

    function test_P5_ValidRankingAfterBadAttemptsSucceeds() public {
        uint256 id = _bad();
        _finalize(id, _a(2, 3, 4));
        assertEq(_bal(m2), 500e6);
        assertEq(_bal(m3), 300e6);
        assertEq(_bal(m4), 200e6);
        assertEq(_bal(m1), 0);
        assertEq(_bal(address(esc)), 0);
    }

    function test_P5_TieRule_EqualScoresAscendingIdOrder() public {
        uint256 id = _create3();
        _enter(id, m1);
        _enter(id, m2);
        _enter(id, m3);
        _score(id, 1, 500);
        _score(id, 2, 500);
        _score(id, 3, 500);
        _warpToDeadline(id);
        vm.expectRevert(GauntletEscrow.InvalidRanking.selector);
        _finalize(id, _a(2, 1, 3));
        vm.expectRevert(GauntletEscrow.InvalidRanking.selector);
        _finalize(id, _a(3, 2, 1));
        _finalize(id, _a(1, 2, 3));
        assertEq(_bal(m1), 500e6);
        assertEq(_bal(m2), 300e6);
        assertEq(_bal(m3), 200e6);
    }

    function test_P5_TieRule_TiedHigherLowerIdOmittedReverts() public {
        uint256 id = _create(PRIZE, _twoPlaces());
        _enter(id, m1);
        _enter(id, m2);
        _enter(id, m3);
        _enter(id, m4);
        for (uint256 i = 1; i <= 4; ++i) {
            _score(id, i, 5);
        }
        _warpToDeadline(id);
        vm.expectRevert(GauntletEscrow.HigherScoreOmitted.selector);
        _finalize(id, _a(1, 3)); // entry 2 ties and has lower id than 3
        _finalize(id, _a(1, 2));
        assertEq(_bal(m1), 700e6);
        assertEq(_bal(m2), 300e6);
    }

    function _twoPlaces() internal pure returns (uint16[] memory b) {
        b = new uint16[](2);
        b[0] = 7000;
        b[1] = 3000;
    }
}
