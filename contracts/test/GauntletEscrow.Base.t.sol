// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {GauntletEscrow} from "../GauntletEscrow.sol";
import {MockUSDC} from "./MockUSDC.sol";

abstract contract GauntletEscrowTestBase is Test {
    GauntletEscrow internal esc;
    MockUSDC internal usdc;

    address internal owner = makeAddr("owner");
    address internal host = makeAddr("host");
    address internal treasury = makeAddr("treasury");
    address internal rando = makeAddr("rando");
    address internal m1 = makeAddr("maker1");
    address internal m2 = makeAddr("maker2");
    address internal m3 = makeAddr("maker3");
    address internal m4 = makeAddr("maker4");
    address internal m5 = makeAddr("maker5");
    address internal m6 = makeAddr("maker6");

    uint256 internal constant PRIZE = 1_000e6;
    uint256 internal constant HOST_FUNDS = 1_000_000e6;
    uint256 internal constant T0 = 1_700_000_000;

    function setUp() public virtual {
        vm.warp(T0);
        usdc = new MockUSDC();
        esc = new GauntletEscrow(address(usdc), owner);
        usdc.mint(host, HOST_FUNDS);
        vm.prank(host);
        usdc.approve(address(esc), type(uint256).max);
    }

    // ---------- helpers ----------
    function _bps3() internal pure returns (uint16[] memory b) {
        b = new uint16[](3);
        b[0] = 5000;
        b[1] = 3000;
        b[2] = 2000;
    }

    function _bps1() internal pure returns (uint16[] memory b) {
        b = new uint16[](1);
        b[0] = 10000;
    }

    function _bps5() internal pure returns (uint16[] memory b) {
        b = new uint16[](5);
        b[0] = 3500;
        b[1] = 2500;
        b[2] = 2000;
        b[3] = 1200;
        b[4] = 800;
    }

    function _deadline() internal view returns (uint64) {
        return uint64(block.timestamp + 7 days);
    }

    function _create(uint256 prize, uint16[] memory bps) internal returns (uint256 id) {
        vm.prank(host);
        id = esc.createBounty("{\"title\":\"t\"}", prize, bps, _deadline());
    }

    function _create3() internal returns (uint256) {
        return _create(PRIZE, _bps3());
    }

    function _enter(uint256 id, address maker) internal returns (uint256 eid) {
        vm.prank(maker);
        eid = esc.submitEntry(id, "content");
    }

    function _score(uint256 id, uint256 eid, uint16 s) internal {
        vm.prank(host);
        esc.scoreEntry(id, eid, s);
    }

    function _dq(uint256 id, uint256 eid) internal {
        vm.prank(host);
        esc.disqualifyEntry(id, eid);
    }

    function _finalize(uint256 id, uint256[] memory ranked) internal {
        vm.prank(host);
        esc.finalize(id, ranked);
    }

    function _warpToDeadline(uint256 id) internal {
        vm.warp(esc.getBounty(id).deadline);
    }

    function _warpToGrace(uint256 id) internal {
        vm.warp(uint256(esc.getBounty(id).deadline) + 14 days);
    }

    function _bal(address a) internal view returns (uint256) {
        return usdc.balanceOf(a);
    }

    function _a(uint256 x) internal pure returns (uint256[] memory r) {
        r = new uint256[](1);
        r[0] = x;
    }

    function _a(uint256 x, uint256 y) internal pure returns (uint256[] memory r) {
        r = new uint256[](2);
        r[0] = x;
        r[1] = y;
    }

    function _a(uint256 x, uint256 y, uint256 z) internal pure returns (uint256[] memory r) {
        r = new uint256[](3);
        r[0] = x;
        r[1] = y;
        r[2] = z;
    }

    function _a(uint256 x, uint256 y, uint256 z, uint256 w, uint256 v) internal pure returns (uint256[] memory r) {
        r = new uint256[](5);
        r[0] = x;
        r[1] = y;
        r[2] = z;
        r[3] = w;
        r[4] = v;
    }
}
