// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {GauntletEscrow} from "../GauntletEscrow.sol";
import {GauntletEscrowTestBase} from "./GauntletEscrow.Base.t.sol";

contract GauntletEscrowViewsTest is GauntletEscrowTestBase {
    uint256 internal bid;

    function _maker(uint256 i) internal pure returns (address) {
        return address(uint160(0xA0000 + i));
    }

    /// @dev Builds 120 entries, removing 60 (even ids) through host disqualify cycles.
    ///      First 100 entries, dq evens (50 removed), then 20 more entries, dq evens among them (10 removed).
    function _build120() internal {
        bid = _create3();
        for (uint256 i = 1; i <= 100; ++i) {
            assertEq(_enter(bid, _maker(i)), i);
        }
        for (uint256 id = 2; id <= 100; id += 2) _dq(bid, id);
        for (uint256 i = 101; i <= 120; ++i) {
            assertEq(_enter(bid, _maker(i)), i);
        }
        for (uint256 id = 102; id <= 120; id += 2) _dq(bid, id);
        GauntletEscrow.Bounty memory b = esc.getBounty(bid);
        assertEq(b.entryCount, 120);
        assertEq(b.activeEntryCount, 60);
    }

    function _sorted(uint256[] memory a) internal pure returns (uint256[] memory) {
        for (uint256 i = 1; i < a.length; ++i) {
            uint256 k = a[i];
            uint256 j = i;
            while (j > 0 && a[j - 1] > k) {
                a[j] = a[j - 1];
                --j;
            }
            a[j] = k;
        }
        return a;
    }

    function test_V1_PagingCoversEveryIdOnce() public {
        _build120();
        uint256 seen;
        uint256[] memory counts = new uint256[](121);
        uint256 pages;
        for (uint256 from = 1; from <= 120; from += 50) {
            GauntletEscrow.Entry[] memory page = esc.getEntriesPage(bid, from, 50);
            uint256 expected = 120 - from + 1 < 50 ? 120 - from + 1 : 50;
            assertEq(page.length, expected);
            for (uint256 i; i < page.length; ++i) {
                uint256 id = from + i;
                counts[id]++;
                ++seen;
                assertEq(page[i].maker, _maker(id));
                assertEq(page[i].disqualified, id % 2 == 0);
                GauntletEscrow.Entry memory e = esc.getEntry(bid, id);
                assertEq(page[i].maker, e.maker);
                assertEq(page[i].content, e.content);
                assertEq(page[i].disqualified, e.disqualified);
            }
            ++pages;
        }
        assertEq(pages, 3);
        assertEq(seen, 120);
        for (uint256 id = 1; id <= 120; ++id) assertEq(counts[id], 1);
    }

    function test_V2_LimitCappedAtMaxPageSize() public {
        _build120();
        assertEq(esc.MAX_PAGE_SIZE(), 50);
        assertEq(esc.getEntriesPage(bid, 1, 51).length, 50);
        assertEq(esc.getEntriesPage(bid, 1, 120).length, 50);
        assertEq(esc.getEntriesPage(bid, 1, type(uint256).max).length, 50);
        assertEq(esc.getEntriesPage(bid, 1, 50).length, 50);
        assertEq(esc.getEntriesPage(bid, 1, 7).length, 7);
        // tail truncation also applies below the cap
        assertEq(esc.getEntriesPage(bid, 111, 50).length, 10);
        assertEq(esc.getEntriesPage(bid, 120, 50).length, 1);
        GauntletEscrow.Entry[] memory p = esc.getEntriesPage(bid, 71, 1000);
        assertEq(p.length, 50);
        assertEq(p[0].maker, _maker(71));
        assertEq(p[49].maker, _maker(120));
    }

    function test_V3_BeyondEntryCountAndZeroLimitReturnEmpty() public {
        _build120();
        assertEq(esc.getEntriesPage(bid, 121, 10).length, 0);
        assertEq(esc.getEntriesPage(bid, type(uint256).max, 10).length, 0);
        assertEq(esc.getEntriesPage(bid, 1, 0).length, 0);
        assertEq(esc.getEntriesPage(bid, 60, 0).length, 0);
        // bounty with no entries
        uint256 empty = _create3();
        assertEq(esc.getEntriesPage(empty, 1, 10).length, 0);
    }

    function test_V4_FromIdZeroReverts() public {
        _build120();
        vm.expectRevert(GauntletEscrow.InvalidFromId.selector);
        esc.getEntriesPage(bid, 0, 10);
        vm.expectRevert(GauntletEscrow.InvalidFromId.selector);
        esc.getEntriesPage(bid, 0, 0);
    }

    function test_V5_UnknownBountyReverts() public {
        _build120();
        vm.expectRevert(abi.encodeWithSelector(GauntletEscrow.UnknownBounty.selector, 0));
        esc.getEntriesPage(0, 1, 10);
        vm.expectRevert(abi.encodeWithSelector(GauntletEscrow.UnknownBounty.selector, bid + 1));
        esc.getEntriesPage(bid + 1, 1, 10);
        vm.expectRevert(abi.encodeWithSelector(GauntletEscrow.UnknownBounty.selector, 999));
        esc.getActiveEntryIds(999);
        vm.expectRevert(abi.encodeWithSelector(GauntletEscrow.UnknownBounty.selector, 0));
        esc.getActiveEntryIds(0);
    }

    function test_V6_ActiveEntryIdsMatchNonRemoved() public {
        _build120();
        uint256[] memory ids = esc.getActiveEntryIds(bid);
        assertEq(ids.length, esc.getBounty(bid).activeEntryCount);
        assertEq(ids.length, 60);
        // each reported id is active, unique, in range
        uint256[] memory sorted = _sorted(ids);
        uint256[] memory expected = new uint256[](60);
        uint256 n;
        for (uint256 id = 1; id <= 120; ++id) {
            if (id % 2 == 1) expected[n++] = id;
        }
        assertEq(n, 60);
        assertEq(sorted, expected);
        for (uint256 i; i < sorted.length; ++i) {
            assertFalse(esc.getEntry(bid, sorted[i]).disqualified);
        }
    }

    function test_V6_ActiveEntryIdsTrackSubmitAndRemove() public {
        bid = _create3();
        assertEq(esc.getActiveEntryIds(bid).length, 0);
        for (uint256 i = 1; i <= 5; ++i) _enter(bid, _maker(i));
        assertEq(_sorted(esc.getActiveEntryIds(bid)), _a(1, 2, 3, 4, 5));
        _dq(bid, 2);
        uint256[] memory ids = esc.getActiveEntryIds(bid);
        assertEq(ids.length, 4);
        uint256[] memory exp4 = new uint256[](4);
        exp4[0] = 1;
        exp4[1] = 3;
        exp4[2] = 4;
        exp4[3] = 5;
        assertEq(_sorted(ids), exp4);
        _dq(bid, 5);
        _dq(bid, 1);
        assertEq(_sorted(esc.getActiveEntryIds(bid)), _a(3, 4));
        // returned array is a copy: later mutation does not affect state
        uint256[] memory copy = esc.getActiveEntryIds(bid);
        copy[0] = 999;
        assertEq(_sorted(esc.getActiveEntryIds(bid)), _a(3, 4));
    }

    function test_V7_GetEntriesReturnsAllHistorical() public {
        _build120();
        GauntletEscrow.Entry[] memory all = esc.getEntries(bid);
        assertEq(all.length, 120);
        for (uint256 i; i < all.length; ++i) {
            uint256 id = i + 1;
            assertEq(all[i].maker, _maker(id));
            assertEq(all[i].disqualified, id % 2 == 0);
        }
        // getEntries and concatenated pages agree
        uint256 idx;
        for (uint256 from = 1; from <= 120; from += 50) {
            GauntletEscrow.Entry[] memory page = esc.getEntriesPage(bid, from, 50);
            for (uint256 i; i < page.length; ++i) {
                assertEq(page[i].maker, all[idx].maker);
                assertEq(page[i].disqualified, all[idx].disqualified);
                ++idx;
            }
        }
        assertEq(idx, 120);
    }
}
