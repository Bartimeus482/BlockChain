// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract EscrowServiceOTP is Ownable {
    IERC20 public token;

    struct Escrow {
        address sender;
        address receiver;
        uint256 amount;
        bytes32 secretHash; // Hash de l’OTP
        bool released;
    }

    mapping(uint256 => Escrow) public escrows;
    uint256 public escrowCount;

    event EscrowCreated(uint256 escrowId, address sender, address receiver, uint256 amount);
    event Released(uint256 escrowId, address receiver);

    constructor(address tokenAddress) Ownable(msg.sender) {
        token = IERC20(tokenAddress);
    }

    /// @notice Créer un nouvel escrow avec un OTP
    /// @param _receiver Adresse du bénéficiaire
    /// @param _amount Montant à bloquer
    /// @param _secretHash Hash de l’OTP généré côté off-chain (ex: keccak256 du code)
    function createEscrow(address _receiver, uint256 _amount, bytes32 _secretHash)
        external
        returns (uint256)
    {
        require(_amount > 0, "Amount must be > 0");
        require(token.transferFrom(msg.sender, address(this), _amount), "Transfer failed");

        escrowCount++;
        escrows[escrowCount] = Escrow({
            sender: msg.sender,
            receiver: _receiver,
            amount: _amount,
            secretHash: _secretHash,
            released: false
        });

        emit EscrowCreated(escrowCount, msg.sender, _receiver, _amount);
        return escrowCount;
    }

    /// @notice Le bénéficiaire libère les fonds en prouvant qu'il connaît l'OTP
    /// @param escrowId Identifiant de l’escrow
    /// @param secret Code OTP saisi par le bénéficiaire
    function release(uint256 escrowId, string memory secret) external {
        Escrow storage e = escrows[escrowId];
        require(msg.sender == e.receiver, "Only receiver can claim");
        require(!e.released, "Already released");
        require(keccak256(abi.encodePacked(secret)) == e.secretHash, "Invalid OTP");

        e.released = true;
        require(token.transfer(e.receiver, e.amount), "Transfer failed");

        emit Released(escrowId, e.receiver);
    }
}
