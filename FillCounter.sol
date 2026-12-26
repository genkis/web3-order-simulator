// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice Educational counter only. No tokens, funds, settlement or access control.
contract FillCounter {
    uint256 public constant SIZE = 10;
    uint256 public filled;

    event Filled(uint256 amount, uint256 total);

    function fill(uint256 amount) external {
        require(amount > 0, "Zero amount");
        require(amount <= SIZE - filled, "Order exceeded");
        filled += amount;
        emit Filled(amount, filled);
    }
}
