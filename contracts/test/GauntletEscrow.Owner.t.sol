// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {GauntletEscrow} from "../GauntletEscrow.sol";
import {GauntletEscrowTestBase} from "./GauntletEscrow.Base.t.sol";

/// O: renounceOwnership is disabled; two-step ownership transfer still works.
contract GauntletEscrowOwnerTest is GauntletEscrowTestBase {
    address internal newOwner = makeAddr("newOwner");

    function _unauth(address who) internal pure returns (bytes memory) {
        return abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, who);
    }

    function _transferAndAccept() internal {
        vm.prank(owner);
        esc.transferOwnership(newOwner);
        vm.prank(newOwner);
        esc.acceptOwnership();
    }

    // ---------- renounce ----------
    function test_O_OwnerRenounceRevertsRenounceDisabled() public {
        vm.prank(owner);
        vm.expectRevert(GauntletEscrow.RenounceDisabled.selector);
        esc.renounceOwnership();
    }

    function test_O_OwnerUnchangedAfterFailedRenounce() public {
        vm.prank(owner);
        vm.expectRevert(GauntletEscrow.RenounceDisabled.selector);
        esc.renounceOwnership();
        assertEq(esc.owner(), owner);
        assertEq(esc.pendingOwner(), address(0));
        // owner retains privileges
        vm.prank(owner);
        esc.pause();
        assertTrue(esc.paused());
    }

    function test_O_RenounceWhilePausedRevertsAndOwnerCanUnpause() public {
        vm.prank(owner);
        esc.pause();
        assertTrue(esc.paused());

        vm.prank(owner);
        vm.expectRevert(GauntletEscrow.RenounceDisabled.selector);
        esc.renounceOwnership();

        assertEq(esc.owner(), owner);
        assertTrue(esc.paused());

        vm.prank(owner);
        esc.unpause();
        assertFalse(esc.paused());
    }

    function test_O_NonOwnerRenounceRevertsUnauthorized() public {
        vm.prank(rando);
        vm.expectRevert(_unauth(rando));
        esc.renounceOwnership();
        assertEq(esc.owner(), owner);
    }

    function test_O_HostNonOwnerRenounceRevertsUnauthorized() public {
        vm.prank(host);
        vm.expectRevert(_unauth(host));
        esc.renounceOwnership();
        assertEq(esc.owner(), owner);
    }

    function test_O_PendingOwnerCannotRenounceBeforeAccept() public {
        vm.prank(owner);
        esc.transferOwnership(newOwner);
        vm.prank(newOwner);
        vm.expectRevert(_unauth(newOwner));
        esc.renounceOwnership();
        assertEq(esc.owner(), owner);
    }

    function test_O_NewOwnerRenounceAlsoReverts() public {
        _transferAndAccept();
        vm.prank(newOwner);
        vm.expectRevert(GauntletEscrow.RenounceDisabled.selector);
        esc.renounceOwnership();
        assertEq(esc.owner(), newOwner);
    }

    // ---------- two-step transfer ----------
    function test_O_TransferOwnershipSetsPendingOnly() public {
        vm.expectEmit(true, true, false, false, address(esc));
        emit Ownable2StepEvents.OwnershipTransferStarted(owner, newOwner);
        vm.prank(owner);
        esc.transferOwnership(newOwner);

        assertEq(esc.pendingOwner(), newOwner);
        assertEq(esc.owner(), owner);
    }

    function test_O_NonOwnerCannotStartTransfer() public {
        vm.prank(rando);
        vm.expectRevert(_unauth(rando));
        esc.transferOwnership(rando);
        assertEq(esc.pendingOwner(), address(0));
        assertEq(esc.owner(), owner);
    }

    function test_O_OnlyPendingOwnerCanAccept() public {
        vm.prank(owner);
        esc.transferOwnership(newOwner);
        vm.prank(rando);
        vm.expectRevert(_unauth(rando));
        esc.acceptOwnership();
        assertEq(esc.owner(), owner);
        assertEq(esc.pendingOwner(), newOwner);
    }

    function test_O_AcceptOwnershipCompletesTransfer() public {
        vm.prank(owner);
        esc.transferOwnership(newOwner);
        assertEq(esc.owner(), owner);

        vm.expectEmit(true, true, false, false, address(esc));
        emit Ownable.OwnershipTransferred(owner, newOwner);
        vm.prank(newOwner);
        esc.acceptOwnership();

        assertEq(esc.owner(), newOwner);
        assertEq(esc.pendingOwner(), address(0));
    }

    function test_O_NewOwnerCanPauseUnpauseAndSetFee() public {
        _transferAndAccept();

        vm.prank(newOwner);
        esc.pause();
        assertTrue(esc.paused());
        vm.prank(newOwner);
        esc.unpause();
        assertFalse(esc.paused());

        vm.prank(newOwner);
        esc.setFee(250, treasury);
        assertEq(esc.feeBps(), 250);
    }

    function test_O_OldOwnerLosesPrivilegesAfterAccept() public {
        _transferAndAccept();

        vm.prank(owner);
        vm.expectRevert(_unauth(owner));
        esc.pause();

        vm.prank(newOwner);
        esc.pause();

        vm.prank(owner);
        vm.expectRevert(_unauth(owner));
        esc.unpause();

        vm.prank(owner);
        vm.expectRevert(_unauth(owner));
        esc.setFee(100, treasury);
        assertEq(esc.feeBps(), 0);

        vm.prank(owner);
        vm.expectRevert(_unauth(owner));
        esc.renounceOwnership();
    }

    function test_O_OldOwnerKeepsPrivilegesUntilAccept() public {
        vm.prank(owner);
        esc.transferOwnership(newOwner);
        vm.prank(owner);
        esc.pause();
        assertTrue(esc.paused());
        vm.prank(newOwner);
        vm.expectRevert(_unauth(newOwner));
        esc.unpause();
    }

    // ---------- constructor ----------
    function testFuzz_O_ConstructorOwnerIsExactEOA(address eoa) public {
        vm.assume(eoa != address(0));
        GauntletEscrow e = new GauntletEscrow(address(usdc), eoa);
        assertEq(e.owner(), eoa);
        assertEq(e.pendingOwner(), address(0));
    }

    function test_O_ConstructorOwnerIsArbitraryEOAImmediately() public {
        address eoa = makeAddr("arbitraryEOA");
        GauntletEscrow e = new GauntletEscrow(address(usdc), eoa);
        assertEq(e.owner(), eoa);
        assertEq(e.pendingOwner(), address(0));
        assertNotEq(e.owner(), address(this));

        // that EOA can act as owner right away, no transfer/accept needed
        vm.prank(eoa);
        e.pause();
        assertTrue(e.paused());
    }

    function test_O_ConstructorZeroOwnerReverts() public {
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableInvalidOwner.selector, address(0)));
        new GauntletEscrow(address(usdc), address(0));
    }
}

/// Local mirror of Ownable2Step's event so it can be referenced in expectEmit.
interface Ownable2StepEvents {
    event OwnershipTransferStarted(address indexed previousOwner, address indexed newOwner);
}
