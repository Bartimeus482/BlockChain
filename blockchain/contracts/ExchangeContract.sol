// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./TreasuryContract.sol";

interface ITreasury {
    function depositFees(address from, uint256 amount) external;
}

contract ExchangeContract is Ownable {
    mapping(string => uint256) private exchangeRates;
    mapping(string => uint256) private spreads;

    IERC20 public token;
    TreasuryContract public treasury;

    event Conversion(
        string fromCurrency,
        string toCurrency,
        uint256 amountIn,
        uint256 amountOut,
        uint256 fee
    );

    constructor(address tokenAddress, address treasuryAddress) Ownable(msg.sender) {
        token = IERC20(tokenAddress);
        treasury = TreasuryContract(treasuryAddress);
    }

    // Définir un taux de change
    function setExchangeRate(string memory currency, uint256 rate) external onlyOwner {
        require(rate > 0, "Rate must be positive");
        exchangeRates[currency] = rate;
    }

    // Définir le spread (en basis points : 100 = 1%)
    function setSpread(string memory currency, uint256 spreadBps) external onlyOwner {
        require(spreadBps <= 1000, "Spread too high (max 10%)");
        spreads[currency] = spreadBps;
    }

    // Conversion devise -> Token
    function convertToToken(string memory currency, uint256 amountInCurrency)
        external
        returns (uint256)
    {
        uint256 rate = exchangeRates[currency];
        require(rate > 0, "Rate not available");

        uint256 spreadBps = spreads[currency];
        uint256 grossAmount = (amountInCurrency * rate) / 1e18;
        uint256 fee = (grossAmount * spreadBps) / 10000;
        uint256 finalAmount = grossAmount - fee;

        // ✅ Transfert des frais au Treasury
        require(token.approve(address(treasury), fee), "Approve failed");
        treasury.depositFees(address(this), fee);

        emit Conversion(currency, "TOKEN", amountInCurrency, finalAmount, fee);
        return finalAmount;
    }

    // Conversion Token -> devise
    function convertFromToken(string memory currency, uint256 amountInToken)
        external
        returns (uint256)
    {
        uint256 rate = exchangeRates[currency];
        require(rate > 0, "Rate not available");

        uint256 spreadBps = spreads[currency];
        uint256 grossAmount = (amountInToken * 1e18) / rate;
        uint256 fee = (grossAmount * spreadBps) / 10000;
        uint256 finalAmount = grossAmount - fee;

        // ✅ Transfert des frais au Treasury
        require(token.approve(address(treasury), fee), "Approve failed");
        treasury.depositFees(address(this), fee);

        emit Conversion("TOKEN", currency, amountInToken, finalAmount, fee);
        return finalAmount;
    }

    function getExchangeRate(string memory currency) external view returns (uint256) {
        return exchangeRates[currency];
    }

    function getSpread(string memory currency) external view returns (uint256) {
        return spreads[currency];
    }
}
