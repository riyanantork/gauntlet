// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {GauntletEscrow} from "../GauntletEscrow.sol";
import {GauntletEscrowTestBase} from "./GauntletEscrow.Base.t.sol";

/// Z: pause only blocks createBounty and submitEntry; everything else (incl. payouts) keeps working.
contract GauntletEscrowPauseTest is GauntletEscrowTestBase {
    function _pause() internal {
        vm.prank(owner);
        esc.pause();
    }

    function _createRaw() internal returns (uint256) {
        vm.prank(host);
        return esc.createBounty("{\"title\":\"t\"}", PRIZE, _bps3(), _deadline());
    }

    // ---------- access / flag ----------
    function test_Z_OwnerCanPauseAndUnpause() public {
        assertFalse(esc.paused());
        vm.prank(owner);
        esc.pause();
        assertTrue(esc.paused());
        vm.prank(owner);
        esc.unpause();
        assertFalse(esc.paused());
    }

    function test_Z_EmitsPausedAndUnpaused() public {
        vm.expectEmit(false, false, false, true, address(esc));
        emit Pausable.Paused(owner);
        vm.prank(owner);
        esc.pause();
        vm.expectEmit(false, false, false, true, address(esc));
        emit Pausable.Unpaused(owner);
        vm.prank(owner);
        esc.unpause();
    }

    function test_Z_NonOwnerCannotPause() public {
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, rando));
        vm.prank(rando);
        esc.pause();
        assertFalse(esc.paused());
    }

    function test_Z_HostNonOwnerCannotUnpause() public {
        _pause();
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, host));
        vm.prank(host);
        esc.unpause();
        assertTrue(esc.paused());
    }

    function test_Z_PauseTwiceReverts() public {
        _pause();
        vm.expectRevert(Pausable.EnforcedPause.selector);
        vm.prank(owner);
        esc.pause();
    }

    function test_Z_UnpauseWhenNotPausedReverts() public {
        vm.expectRevert(Pausable.ExpectedPause.selector);
        vm.prank(owner);
        esc.unpause();
    }

    // ---------- blocked while paused ----------
    function test_Z_CreateBountyRevertsWhenPaused() public {
        _pause();
        uint256 pre = _bal(host);
        vm.expectRevert(Pausable.EnforcedPause.selector);
        _createRaw();
        assertEq(_bal(host), pre);
        assertEq(esc.bountyCount(), 0);
    }

    function test_Z_SubmitEntryRevertsWhenPaused() public {
        uint256 id = _create3();
        _pause();
        vm.expectRevert(Pausable.EnforcedPause.selector);
        vm.prank(m1);
        esc.submitEntry(id, "content");
        assertEq(esc.entryIdOf(id, m1), 0);
        assertEq(esc.getBounty(id).activeEntryCount, 0);
    }

    function test_Z_CreateAndSubmitWorkAgainAfterUnpause() public {
        _pause();
        vm.prank(owner);
        esc.unpause();
        uint256 id = _createRaw();
        assertEq(id, 1);
        uint256 e = _enter(id, m1);
        assertEq(e, 1);
        assertEq(esc.getBounty(id).activeEntryCount, 1);
    }

    // ---------- still working while paused ----------
    function test_Z_UpdateEntryWorksWhenPaused() public {
        uint256 id = _create3();
        uint256 e = _enter(id, m1);
        _score(id, e, 500);
        _pause();
        vm.expectEmit(true, false, true, true, address(esc));
        emit GauntletEscrow.EntryUpdated(id, e, m1);
        vm.prank(m1);
        esc.updateEntry(id, "new content");
        GauntletEscrow.Entry memory en = esc.getEntry(id, e);
        assertEq(en.content, "new content");
        assertEq(en.score, 0);
        assertFalse(en.scored);
    }

    function test_Z_ScoreEntryWorksWhenPaused() public {
        uint256 id = _create3();
        uint256 e = _enter(id, m1);
        _pause();
        _score(id, e, 700);
        assertEq(esc.getEntry(id, e).score, 700);
        assertTrue(esc.getEntry(id, e).scored);
    }

    function test_Z_ScoreEntriesWorksWhenPaused() public {
        uint256 id = _create3();
        uint256 e1 = _enter(id, m1);
        uint256 e2 = _enter(id, m2);
        _pause();
        uint16[] memory s = new uint16[](2);
        s[0] = 300;
        s[1] = 900;
        vm.prank(host);
        esc.scoreEntries(id, _a(e1, e2), s);
        assertEq(esc.getEntry(id, e1).score, 300);
        assertEq(esc.getEntry(id, e2).score, 900);
    }

    function test_Z_DisqualifyEntryWorksWhenPaused() public {
        uint256 id = _create3();
        uint256 e = _enter(id, m1);
        _pause();
        vm.expectEmit(true, false, true, true, address(esc));
        emit GauntletEscrow.EntryDisqualified(id, e, m1);
        _dq(id, e);
        assertTrue(esc.getEntry(id, e).disqualified);
        assertEq(esc.getBounty(id).activeEntryCount, 0);
    }

    function test_Z_FinalizePaysWinnersWhenPaused() public {
        uint256 pre = _bal(host);
        uint256 id = _create3();
        uint256 e1 = _enter(id, m1);
        uint256 e2 = _enter(id, m2);
        uint256 e3 = _enter(id, m3);
        _score(id, e1, 900);
        _score(id, e2, 800);
        _score(id, e3, 700);
        _warpToDeadline(id);
        _pause();
        _finalize(id, _a(e1, e2, e3));
        assertEq(_bal(m1), 500e6);
        assertEq(_bal(m2), 300e6);
        assertEq(_bal(m3), 200e6);
        assertEq(_bal(host), pre - PRIZE);
        assertEq(_bal(address(esc)), 0);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Finalized));
    }

    function test_Z_SettleExpiredWorksWhenPaused() public {
        uint256 pre = _bal(host);
        uint256 id = _create3();
        uint256 e1 = _enter(id, m1);
        uint256 e2 = _enter(id, m2);
        _score(id, e1, 100);
        _score(id, e2, 400);
        _warpToGrace(id);
        _pause();
        vm.prank(rando);
        esc.settleExpired(id);
        // two entries, three places: rank1 50%, rank2 30%, missing 20% back to host
        assertEq(_bal(m2), 500e6);
        assertEq(_bal(m1), 300e6);
        assertEq(_bal(host), pre - PRIZE + 200e6);
        assertEq(_bal(address(esc)), 0);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Finalized));
    }

    function test_Z_CancelBountyRefundsWhenPaused() public {
        uint256 pre = _bal(host);
        uint256 id = _create3();
        _pause();
        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.BountyCancelled(id);
        vm.prank(host);
        esc.cancelBounty(id);
        assertEq(_bal(host), pre);
        assertEq(_bal(address(esc)), 0);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Cancelled));
    }

    function test_Z_ClaimDeferredCreditWorksWhenPaused() public {
        uint256 id = _create3();
        uint256 e1 = _enter(id, m1);
        _score(id, e1, 900);
        usdc.setBlocked(m1, true);
        _warpToDeadline(id);
        _finalize(id, _a(e1));
        assertEq(esc.pendingWithdrawals(m1), 500e6);
        assertEq(_bal(m1), 0);
        assertEq(_bal(address(esc)), 500e6);

        usdc.setBlocked(m1, false);
        _pause();
        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.Claimed(m1, 500e6);
        vm.prank(m1);
        esc.claim();
        assertEq(_bal(m1), 500e6);
        assertEq(esc.pendingWithdrawals(m1), 0);
        assertEq(_bal(address(esc)), 0);
    }

    function test_Z_SetFeeWorksWhenPaused() public {
        _pause();
        vm.expectEmit(false, false, false, true, address(esc));
        emit GauntletEscrow.FeeUpdated(250, treasury);
        vm.prank(owner);
        esc.setFee(250, treasury);
        assertEq(esc.feeBps(), 250);
        assertEq(esc.treasury(), treasury);
    }

    function test_Z_ViewsWorkWhenPaused() public {
        uint256 id = _create3();
        uint256 e = _enter(id, m1);
        _pause();
        assertEq(esc.bountyCount(), 1);
        assertEq(esc.getBounty(id).host, host);
        assertEq(esc.getBounties(1, 10).length, 1);
        assertEq(esc.getEntry(id, e).maker, m1);
        assertEq(esc.getEntries(id).length, 1);
        assertEq(esc.getEntriesPage(id, 1, 10).length, 1);
        assertEq(esc.getActiveEntryIds(id).length, 1);
        assertEq(esc.entryIdOf(id, m1), e);
        assertEq(esc.getPayouts(id).length, 0);
        assertEq(esc.feeBps(), 0);
        assertEq(esc.treasury(), address(0));
        assertEq(address(esc.usdc()), address(usdc));
        assertEq(esc.pendingWithdrawals(m1), 0);
    }

    function test_Z_ExistingBountyFlowSurvivesPauseUnpauseCycle() public {
        uint256 id = _create3();
        uint256 e1 = _enter(id, m1);
        _pause();
        _score(id, e1, 600);
        vm.prank(owner);
        esc.unpause();
        uint256 e2 = _enter(id, m2);
        _score(id, e2, 100);
        _warpToDeadline(id);
        _finalize(id, _a(e1, e2));
        assertEq(_bal(m1), 500e6);
        assertEq(_bal(m2), 300e6);
    }
}
