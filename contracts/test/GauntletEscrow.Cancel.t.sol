// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {GauntletEscrow} from "../GauntletEscrow.sol";
import {GauntletEscrowTestBase} from "./GauntletEscrow.Base.t.sol";

/// C1: cancel after every entry was removed (activeEntryCount == 0) recovers the full pool.
contract GauntletEscrowCancelTest is GauntletEscrowTestBase {
    function _enter3(uint256 id) internal returns (uint256 e1, uint256 e2, uint256 e3) {
        e1 = _enter(id, m1);
        e2 = _enter(id, m2);
        e3 = _enter(id, m3);
    }

    function test_C1_RemoveEveryEntryThenCancelRecoversFullPool() public {
        uint256 pre = _bal(host);
        uint256 id = _create(PRIZE, _bps3());
        assertEq(_bal(host), pre - PRIZE);
        (uint256 e1, uint256 e2, uint256 e3) = _enter3(id);
        _dq(id, e1);
        _dq(id, e2);
        _dq(id, e3);
        assertEq(esc.getBounty(id).activeEntryCount, 0);
        assertEq(esc.getBounty(id).entryCount, 3);

        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.BountyCancelled(id);
        vm.prank(host);
        esc.cancelBounty(id);

        assertEq(_bal(host), pre, "full pool recovered to the unit");
        assertEq(_bal(address(esc)), 0);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Cancelled));

        // follow-ups revert BountyNotOpen
        vm.expectRevert(GauntletEscrow.BountyNotOpen.selector);
        vm.prank(rando);
        esc.submitEntry(id, "x");

        uint256[] memory none = new uint256[](0);
        _warpToDeadline(id);
        vm.expectRevert(GauntletEscrow.BountyNotOpen.selector);
        vm.prank(host);
        esc.finalize(id, none);

        _warpToGrace(id);
        vm.expectRevert(GauntletEscrow.BountyNotOpen.selector);
        esc.settleExpired(id);
        assertEq(_bal(host), pre);
    }

    function test_C1_CancelWithOneEntryNotRemovedRevertsHasEntries() public {
        uint256 id = _create3();
        (uint256 e1, uint256 e2,) = _enter3(id);
        _dq(id, e1);
        _dq(id, e2);
        vm.expectRevert(GauntletEscrow.HasEntries.selector);
        vm.prank(host);
        esc.cancelBounty(id);
        assertEq(_bal(address(esc)), PRIZE);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Open));
    }

    function test_C1_CancelWithNoRemovalRevertsHasEntries() public {
        uint256 id = _create3();
        _enter3(id);
        vm.expectRevert(GauntletEscrow.HasEntries.selector);
        vm.prank(host);
        esc.cancelBounty(id);
    }

    function test_C1_RemoveAllButOneThenCancelRevertsHasEntries() public {
        uint256 id = _create3();
        (, uint256 e2, uint256 e3) = _enter3(id);
        _dq(id, e2);
        _dq(id, e3);
        assertEq(esc.getBounty(id).activeEntryCount, 1);
        vm.expectRevert(GauntletEscrow.HasEntries.selector);
        vm.prank(host);
        esc.cancelBounty(id);
    }

    function test_C1_RemoveAllFee250PrizeRefundedFeeStaysWithTreasury() public {
        vm.prank(owner);
        esc.setFee(250, treasury);
        uint256 pre = _bal(host);
        uint256 id = _create3();
        uint256 fee = 25e6;
        (uint256 e1, uint256 e2, uint256 e3) = _enter3(id);
        _dq(id, e1);
        _dq(id, e2);
        _dq(id, e3);
        vm.prank(host);
        esc.cancelBounty(id);
        assertEq(_bal(host), pre - fee, "prize refunded, fee not");
        assertEq(_bal(treasury), fee);
        assertEq(_bal(address(esc)), 0);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Cancelled));
    }

    function test_C1_CancelAfterDeadlineWhenAllRemovedBeforeSucceeds() public {
        uint256 pre = _bal(host);
        uint256 id = _create3();
        (uint256 e1, uint256 e2, uint256 e3) = _enter3(id);
        _dq(id, e1);
        _dq(id, e2);
        _dq(id, e3);
        _warpToDeadline(id);

        vm.expectEmit(true, false, false, true, address(esc));
        emit GauntletEscrow.BountyCancelled(id);
        vm.prank(host);
        esc.cancelBounty(id);

        assertEq(_bal(host), pre);
        assertEq(_bal(address(esc)), 0);
        assertEq(uint8(esc.getBounty(id).status), uint8(GauntletEscrow.Status.Cancelled));
    }

    function test_C1_CancelAfterDeadlineWithActiveEntryStillReverts() public {
        uint256 id = _create3();
        _enter(id, m1);
        _warpToDeadline(id);
        vm.expectRevert(GauntletEscrow.HasEntries.selector);
        vm.prank(host);
        esc.cancelBounty(id);
    }

    function test_C1_DisqualifiedMakerCannotReenterThenCancelStillWorks() public {
        uint256 pre = _bal(host);
        uint256 id = _create3();
        uint256 e1 = _enter(id, m1);
        _dq(id, e1);
        vm.expectRevert(GauntletEscrow.AlreadyEntered.selector);
        vm.prank(m1);
        esc.submitEntry(id, "again");
        vm.prank(host);
        esc.cancelBounty(id);
        assertEq(_bal(host), pre);
    }
}
