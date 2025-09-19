// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract TreasuryContract is Ownable {
    IERC20 public token; // Token utilisé pour stocker les frais

    event FeesDeposited(address from, uint256 amount);
    event Withdrawn(address to, uint256 amount);

    constructor(address tokenAddress) Ownable(msg.sender) {
        token = IERC20(tokenAddress);
    }

    // Dépôt de frais (appelé par ExchangeContract)
    function depositFees(address from, uint256 amount) external {
        require(amount > 0, "Amount must be > 0");
        require(token.transferFrom(from, address(this), amount), "Transfer failed");
        emit FeesDeposited(from, amount);
    }

    // Consulter le solde de la trésorerie
    function getBalance() external view returns (uint256) {
        return token.balanceOf(address(this));
    }

    // Retirer des fonds (admin seulement)
    function withdraw(address to, uint256 amount) external onlyOwner {
        require(amount > 0, "Amount must be > 0");
        require(token.balanceOf(address(this)) >= amount, "Insufficient balance");
        require(token.transfer(to, amount), "Transfer failed");
        emit Withdrawn(to, amount);
    }
}
