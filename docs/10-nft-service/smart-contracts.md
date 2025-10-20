# Smart Contracts Specification - NFT Service

## 🏗️ Smart Contract Architecture

**Blockchain**: Polygon (Layer 2 Ethereum)  
**Network**: Polygon Mainnet (Chain ID: 137)  
**Testnet**: Mumbai (Chain ID: 80001)  
**Solidity Version**: ^0.8.19  
**OpenZeppelin**: ^4.9.0

## 📋 Contract Overview

### Core Contracts
1. **NFTCollection.sol** - ERC-721 NFT implementation
2. **Marketplace.sol** - Buy/sell operations
3. **Auction.sol** - Auction system
4. **RoyaltyManager.sol** - Royalty distribution
5. **StakingPool.sol** - NFT staking rewards

### Utility Contracts
6. **AccessControl.sol** - Role-based permissions
7. **PaymentSplitter.sol** - Multi-recipient payments
8. **PriceOracle.sol** - Price feeds integration
9. **EmergencyPause.sol** - Circuit breaker pattern

## 🎨 1. NFTCollection.sol - ERC-721 Implementation

### Features
- **Dynamic Minting**: On-demand NFT creation
- **Batch Operations**: Gas-efficient bulk operations
- **Metadata Management**: IPFS integration
- **Royalty Support**: EIP-2981 compliance
- **Access Control**: Role-based minting permissions

### Contract Structure
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Royalty.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

contract NFTCollection is 
    ERC721, 
    ERC721URIStorage, 
    ERC721Royalty, 
    AccessControl,
    ReentrancyGuard,
    Pausable 
{
    // Roles
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    
    // Collection metadata
    struct CollectionInfo {
        string name;
        string symbol;
        string description;
        string imageURI;
        string bannerURI;
        uint256 maxSupply;
        uint256 currentSupply;
        uint96 royaltyFee; // Basis points (1000 = 10%)
        address royaltyRecipient;
        bool isActive;
    }
    
    // NFT metadata
    struct NFTMetadata {
        string name;
        string description;
        string imageURI;
        string metadataURI;
        uint256 mintedAt;
        address creator;
    }
    
    // State variables
    CollectionInfo public collectionInfo;
    mapping(uint256 => NFTMetadata) public nftMetadata;
    mapping(address => bool) public authorizedMinters;
    
    uint256 private _tokenIdCounter;
    
    // Events
    event NFTMinted(
        uint256 indexed tokenId,
        address indexed to,
        address indexed creator,
        string metadataURI
    );
    
    event CollectionUpdated(string name, string description);
    event RoyaltyUpdated(address recipient, uint96 fee);
    event MinterAuthorized(address minter);
    event MinterRevoked(address minter);
    
    // Constructor
    constructor(
        string memory _name,
        string memory _symbol,
        string memory _description,
        uint256 _maxSupply,
        uint96 _royaltyFee,
        address _royaltyRecipient,
        address _admin
    ) ERC721(_name, _symbol) {
        require(_maxSupply > 0, "Max supply must be greater than 0");
        require(_royaltyFee <= 1000, "Royalty fee cannot exceed 10%");
        require(_royaltyRecipient != address(0), "Invalid royalty recipient");
        
        collectionInfo = CollectionInfo({
            name: _name,
            symbol: _symbol,
            description: _description,
            imageURI: "",
            bannerURI: "",
            maxSupply: _maxSupply,
            currentSupply: 0,
            royaltyFee: _royaltyFee,
            royaltyRecipient: _royaltyRecipient,
            isActive: true
        });
        
        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(ADMIN_ROLE, _admin);
        _grantRole(MINTER_ROLE, _admin);
        
        // Set default royalty
        _setDefaultRoyalty(_royaltyRecipient, _royaltyFee);
    }
    
    // Minting functions
    function mint(
        address to,
        string memory metadataURI,
        string memory name,
        string memory description,
        string memory imageURI
    ) public onlyRole(MINTER_ROLE) nonReentrant whenNotPaused returns (uint256) {
        require(to != address(0), "Cannot mint to zero address");
        require(collectionInfo.currentSupply < collectionInfo.maxSupply, "Max supply reached");
        require(bytes(metadataURI).length > 0, "Metadata URI required");
        
        uint256 tokenId = _tokenIdCounter++;
        
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, metadataURI);
        
        nftMetadata[tokenId] = NFTMetadata({
            name: name,
            description: description,
            imageURI: imageURI,
            metadataURI: metadataURI,
            mintedAt: block.timestamp,
            creator: msg.sender
        });
        
        collectionInfo.currentSupply++;
        
        emit NFTMinted(tokenId, to, msg.sender, metadataURI);
        
        return tokenId;
    }
    
    function batchMint(
        address[] calldata recipients,
        string[] calldata metadataURIs,
        string[] calldata names,
        string[] calldata descriptions,
        string[] calldata imageURIs
    ) external onlyRole(MINTER_ROLE) nonReentrant whenNotPaused {
        require(recipients.length == metadataURIs.length, "Array length mismatch");
        require(recipients.length <= 100, "Batch size too large");
        require(
            collectionInfo.currentSupply + recipients.length <= collectionInfo.maxSupply,
            "Would exceed max supply"
        );
        
        for (uint256 i = 0; i < recipients.length; i++) {
            mint(recipients[i], metadataURIs[i], names[i], descriptions[i], imageURIs[i]);
        }
    }
    
    // Admin functions
    function updateCollection(
        string memory _name,
        string memory _description,
        string memory _imageURI,
        string memory _bannerURI
    ) external onlyRole(ADMIN_ROLE) {
        collectionInfo.name = _name;
        collectionInfo.description = _description;
        collectionInfo.imageURI = _imageURI;
        collectionInfo.bannerURI = _bannerURI;
        
        emit CollectionUpdated(_name, _description);
    }
    
    function updateDefaultRoyalty(
        address recipient,
        uint96 fee
    ) external onlyRole(ADMIN_ROLE) {
        require(fee <= 1000, "Royalty fee cannot exceed 10%");
        require(recipient != address(0), "Invalid recipient");
        
        _setDefaultRoyalty(recipient, fee);
        collectionInfo.royaltyRecipient = recipient;
        collectionInfo.royaltyFee = fee;
        
        emit RoyaltyUpdated(recipient, fee);
    }
    
    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }
    
    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }
    
    // View functions
    function totalSupply() external view returns (uint256) {
        return collectionInfo.currentSupply;
    }
    
    function maxSupply() external view returns (uint256) {
        return collectionInfo.maxSupply;
    }
    
    function getNFTMetadata(uint256 tokenId) external view returns (NFTMetadata memory) {
        require(_exists(tokenId), "Token does not exist");
        return nftMetadata[tokenId];
    }
    
    // Required overrides
    function _burn(uint256 tokenId) internal override(ERC721, ERC721URIStorage, ERC721Royalty) {
        super._burn(tokenId);
        delete nftMetadata[tokenId];
        collectionInfo.currentSupply--;
    }
    
    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }
    
    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC721Royalty, AccessControl) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
```

## 🛒 2. Marketplace.sol - Trading Platform

### Features
- **Fixed Price Sales**: Instant buy functionality
- **Offer System**: Negotiation mechanism
- **Platform Fees**: Configurable commission structure
- **Royalty Enforcement**: Automatic creator payments
- **Escrow System**: Secure payment handling

### Contract Structure
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/interfaces/IERC2981.sol";

contract Marketplace is ReentrancyGuard, Pausable, AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");
    
    // Platform configuration
    struct PlatformConfig {
        uint256 platformFee; // Basis points (250 = 2.5%)
        address feeRecipient;
        uint256 maxRoyalty; // Maximum royalty percentage
        bool requireApproval; // Require approval for listings
    }
    
    // Listing structure
    struct Listing {
        address seller;
        address nftContract;
        uint256 tokenId;
        uint256 price;
        address paymentToken; // address(0) for ETH/MATIC
        uint256 listingTime;
        uint256 expirationTime;
        bool isActive;
    }
    
    // Offer structure
    struct Offer {
        address buyer;
        address nftContract;
        uint256 tokenId;
        uint256 price;
        address paymentToken;
        uint256 expirationTime;
        bool isActive;
    }
    
    // State variables
    PlatformConfig public platformConfig;
    
    mapping(bytes32 => Listing) public listings;
    mapping(bytes32 => Offer) public offers;
    mapping(address => bool) public supportedPaymentTokens;
    mapping(address => uint256) public userBalances;
    
    uint256 public totalListings;
    uint256 public totalSales;
    uint256 public totalVolume;
    
    // Events
    event ItemListed(
        bytes32 indexed listingId,
        address indexed seller,
        address indexed nftContract,
        uint256 tokenId,
        uint256 price,
        address paymentToken
    );
    
    event ItemSold(
        bytes32 indexed listingId,
        address indexed buyer,
        address indexed seller,
        uint256 price,
        uint256 platformFee,
        uint256 royaltyFee
    );
    
    event OfferMade(
        bytes32 indexed offerId,
        address indexed buyer,
        address indexed nftContract,
        uint256 tokenId,
        uint256 price
    );
    
    event OfferAccepted(
        bytes32 indexed offerId,
        address indexed seller,
        address indexed buyer,
        uint256 price
    );
    
    event ListingCancelled(bytes32 indexed listingId);
    event OfferCancelled(bytes32 indexed offerId);
    
    constructor(
        uint256 _platformFee,
        address _feeRecipient,
        address _admin
    ) {
        require(_platformFee <= 1000, "Platform fee too high"); // Max 10%
        require(_feeRecipient != address(0), "Invalid fee recipient");
        
        platformConfig = PlatformConfig({
            platformFee: _platformFee,
            feeRecipient: _feeRecipient,
            maxRoyalty: 1000, // 10%
            requireApproval: false
        });
        
        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(ADMIN_ROLE, _admin);
        
        // Support native token by default
        supportedPaymentTokens[address(0)] = true;
    }
    
    // Listing functions
    function createListing(
        address nftContract,
        uint256 tokenId,
        uint256 price,
        address paymentToken,
        uint256 duration
    ) external nonReentrant whenNotPaused returns (bytes32) {
        require(price > 0, "Price must be greater than 0");
        require(supportedPaymentTokens[paymentToken], "Payment token not supported");
        require(duration > 0 && duration <= 365 days, "Invalid duration");
        
        IERC721 nft = IERC721(nftContract);
        require(nft.ownerOf(tokenId) == msg.sender, "Not token owner");
        require(
            nft.isApprovedForAll(msg.sender, address(this)) || 
            nft.getApproved(tokenId) == address(this),
            "Marketplace not approved"
        );
        
        bytes32 listingId = keccak256(
            abi.encodePacked(nftContract, tokenId, msg.sender, block.timestamp)
        );
        
        listings[listingId] = Listing({
            seller: msg.sender,
            nftContract: nftContract,
            tokenId: tokenId,
            price: price,
            paymentToken: paymentToken,
            listingTime: block.timestamp,
            expirationTime: block.timestamp + duration,
            isActive: true
        });
        
        totalListings++;
        
        emit ItemListed(listingId, msg.sender, nftContract, tokenId, price, paymentToken);
        
        return listingId;
    }
    
    function buyItem(bytes32 listingId) external payable nonReentrant whenNotPaused {
        Listing storage listing = listings[listingId];
        require(listing.isActive, "Listing not active");
        require(block.timestamp < listing.expirationTime, "Listing expired");
        require(msg.sender != listing.seller, "Cannot buy own item");
        
        IERC721 nft = IERC721(listing.nftContract);
        require(nft.ownerOf(listing.tokenId) == listing.seller, "Seller no longer owns token");
        
        uint256 totalPrice = listing.price;
        
        // Handle payment
        if (listing.paymentToken == address(0)) {
            require(msg.value >= totalPrice, "Insufficient payment");
        } else {
            IERC20 token = IERC20(listing.paymentToken);
            require(
                token.transferFrom(msg.sender, address(this), totalPrice),
                "Payment transfer failed"
            );
        }
        
        // Calculate fees
        uint256 platformFee = (totalPrice * platformConfig.platformFee) / 10000;
        uint256 royaltyFee = 0;
        address royaltyRecipient = address(0);
        
        // Check for royalties
        if (IERC165(listing.nftContract).supportsInterface(type(IERC2981).interfaceId)) {
            (royaltyRecipient, royaltyFee) = IERC2981(listing.nftContract)
                .royaltyInfo(listing.tokenId, totalPrice);
                
            if (royaltyFee > (totalPrice * platformConfig.maxRoyalty) / 10000) {
                royaltyFee = (totalPrice * platformConfig.maxRoyalty) / 10000;
            }
        }
        
        uint256 sellerAmount = totalPrice - platformFee - royaltyFee;
        
        // Transfer NFT
        nft.safeTransferFrom(listing.seller, msg.sender, listing.tokenId);
        
        // Distribute payments
        _transferPayment(listing.paymentToken, platformConfig.feeRecipient, platformFee);
        
        if (royaltyFee > 0 && royaltyRecipient != address(0)) {
            _transferPayment(listing.paymentToken, royaltyRecipient, royaltyFee);
        }
        
        _transferPayment(listing.paymentToken, listing.seller, sellerAmount);
        
        // Handle excess payment
        if (listing.paymentToken == address(0) && msg.value > totalPrice) {
            payable(msg.sender).transfer(msg.value - totalPrice);
        }
        
        // Update listing
        listing.isActive = false;
        totalSales++;
        totalVolume += totalPrice;
        
        emit ItemSold(listingId, msg.sender, listing.seller, totalPrice, platformFee, royaltyFee);
    }
    
    function cancelListing(bytes32 listingId) external nonReentrant {
        Listing storage listing = listings[listingId];
        require(listing.seller == msg.sender || hasRole(ADMIN_ROLE, msg.sender), "Unauthorized");
        require(listing.isActive, "Listing not active");
        
        listing.isActive = false;
        
        emit ListingCancelled(listingId);
    }
    
    // Offer functions
    function makeOffer(
        address nftContract,
        uint256 tokenId,
        uint256 price,
        address paymentToken,
        uint256 duration
    ) external payable nonReentrant whenNotPaused returns (bytes32) {
        require(price > 0, "Price must be greater than 0");
        require(supportedPaymentTokens[paymentToken], "Payment token not supported");
        require(duration > 0 && duration <= 30 days, "Invalid duration");
        
        bytes32 offerId = keccak256(
            abi.encodePacked(nftContract, tokenId, msg.sender, block.timestamp)
        );
        
        // Lock payment
        if (paymentToken == address(0)) {
            require(msg.value >= price, "Insufficient payment");
            userBalances[msg.sender] += msg.value;
        } else {
            IERC20 token = IERC20(paymentToken);
            require(
                token.transferFrom(msg.sender, address(this), price),
                "Payment transfer failed"
            );
            userBalances[msg.sender] += price;
        }
        
        offers[offerId] = Offer({
            buyer: msg.sender,
            nftContract: nftContract,
            tokenId: tokenId,
            price: price,
            paymentToken: paymentToken,
            expirationTime: block.timestamp + duration,
            isActive: true
        });
        
        emit OfferMade(offerId, msg.sender, nftContract, tokenId, price);
        
        return offerId;
    }
    
    function acceptOffer(bytes32 offerId) external nonReentrant whenNotPaused {
        Offer storage offer = offers[offerId];
        require(offer.isActive, "Offer not active");
        require(block.timestamp < offer.expirationTime, "Offer expired");
        
        IERC721 nft = IERC721(offer.nftContract);
        require(nft.ownerOf(offer.tokenId) == msg.sender, "Not token owner");
        require(
            nft.isApprovedForAll(msg.sender, address(this)) || 
            nft.getApproved(offer.tokenId) == address(this),
            "Marketplace not approved"
        );
        
        uint256 totalPrice = offer.price;
        
        // Calculate fees (same logic as buyItem)
        uint256 platformFee = (totalPrice * platformConfig.platformFee) / 10000;
        uint256 royaltyFee = 0;
        address royaltyRecipient = address(0);
        
        if (IERC165(offer.nftContract).supportsInterface(type(IERC2981).interfaceId)) {
            (royaltyRecipient, royaltyFee) = IERC2981(offer.nftContract)
                .royaltyInfo(offer.tokenId, totalPrice);
                
            if (royaltyFee > (totalPrice * platformConfig.maxRoyalty) / 10000) {
                royaltyFee = (totalPrice * platformConfig.maxRoyalty) / 10000;
            }
        }
        
        uint256 sellerAmount = totalPrice - platformFee - royaltyFee;
        
        // Transfer NFT
        nft.safeTransferFrom(msg.sender, offer.buyer, offer.tokenId);
        
        // Distribute payments from escrow
        userBalances[offer.buyer] -= totalPrice;
        
        _transferPayment(offer.paymentToken, platformConfig.feeRecipient, platformFee);
        
        if (royaltyFee > 0 && royaltyRecipient != address(0)) {
            _transferPayment(offer.paymentToken, royaltyRecipient, royaltyFee);
        }
        
        _transferPayment(offer.paymentToken, msg.sender, sellerAmount);
        
        // Update offer
        offer.isActive = false;
        totalSales++;
        totalVolume += totalPrice;
        
        emit OfferAccepted(offerId, msg.sender, offer.buyer, totalPrice);
    }
    
    function cancelOffer(bytes32 offerId) external nonReentrant {
        Offer storage offer = offers[offerId];
        require(offer.buyer == msg.sender, "Not offer maker");
        require(offer.isActive, "Offer not active");
        
        // Refund locked payment
        userBalances[msg.sender] -= offer.price;
        _transferPayment(offer.paymentToken, msg.sender, offer.price);
        
        offer.isActive = false;
        
        emit OfferCancelled(offerId);
    }
    
    // Internal helper functions
    function _transferPayment(address token, address to, uint256 amount) internal {
        if (amount == 0) return;
        
        if (token == address(0)) {
            payable(to).transfer(amount);
        } else {
            IERC20(token).transfer(to, amount);
        }
    }
    
    // Admin functions
    function updatePlatformConfig(
        uint256 _platformFee,
        address _feeRecipient,
        uint256 _maxRoyalty
    ) external onlyRole(ADMIN_ROLE) {
        require(_platformFee <= 1000, "Platform fee too high");
        require(_feeRecipient != address(0), "Invalid fee recipient");
        require(_maxRoyalty <= 1000, "Max royalty too high");
        
        platformConfig.platformFee = _platformFee;
        platformConfig.feeRecipient = _feeRecipient;
        platformConfig.maxRoyalty = _maxRoyalty;
    }
    
    function addPaymentToken(address token) external onlyRole(ADMIN_ROLE) {
        supportedPaymentTokens[token] = true;
    }
    
    function removePaymentToken(address token) external onlyRole(ADMIN_ROLE) {
        supportedPaymentTokens[token] = false;
    }
    
    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }
    
    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }
    
    // Emergency withdrawal
    function emergencyWithdraw(address token, uint256 amount) external onlyRole(ADMIN_ROLE) {
        _transferPayment(token, msg.sender, amount);
    }
    
    // View functions
    function getListingInfo(bytes32 listingId) external view returns (Listing memory) {
        return listings[listingId];
    }
    
    function getOfferInfo(bytes32 offerId) external view returns (Offer memory) {
        return offers[offerId];
    }
    
    function isListingActive(bytes32 listingId) external view returns (bool) {
        Listing memory listing = listings[listingId];
        return listing.isActive && block.timestamp < listing.expirationTime;
    }
    
    function isOfferActive(bytes32 offerId) external view returns (bool) {
        Offer memory offer = offers[offerId];
        return offer.isActive && block.timestamp < offer.expirationTime;
    }
}
```

## 🎯 3. Auction.sol - Auction System

### Features
- **English Auctions**: Ascending price auctions
- **Dutch Auctions**: Descending price auctions  
- **Reserve Prices**: Minimum acceptable bids
- **Auto-extension**: Prevent sniping
- **Bid Escrow**: Secure bid management

### Key Functions
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract Auction is ReentrancyGuard, Pausable, AccessControl {
    enum AuctionType { English, Dutch }
    enum AuctionStatus { Scheduled, Active, Ended, Cancelled }
    
    struct AuctionData {
        address seller;
        address nftContract;
        uint256 tokenId;
        AuctionType auctionType;
        uint256 startingPrice;
        uint256 reservePrice;
        uint256 currentBid;
        address highestBidder;
        uint256 startTime;
        uint256 endTime;
        uint256 bidIncrement;
        uint256 autoExtendMinutes;
        AuctionStatus status;
        address paymentToken;
    }
    
    // Core auction functions
    function createAuction(
        address nftContract,
        uint256 tokenId,
        AuctionType auctionType,
        uint256 startingPrice,
        uint256 reservePrice,
        uint256 duration,
        uint256 bidIncrement
    ) external returns (uint256 auctionId);
    
    function placeBid(uint256 auctionId, uint256 bidAmount) external payable;
    function endAuction(uint256 auctionId) external;
    function cancelAuction(uint256 auctionId) external;
    function claimNFT(uint256 auctionId) external;
    function withdrawBid(uint256 auctionId) external;
}
```

## 💰 4. RoyaltyManager.sol - Royalty Distribution

### Features
- **Multi-recipient Splits**: Support multiple royalty recipients
- **Automatic Distribution**: Gas-efficient batch payments
- **Configurable Percentages**: Flexible royalty structures
- **History Tracking**: Complete royalty payment history

```solidity
contract RoyaltyManager {
    struct RoyaltyInfo {
        address[] recipients;
        uint256[] percentages; // Basis points
        uint256 totalPercentage;
        bool isActive;
    }
    
    mapping(address => mapping(uint256 => RoyaltyInfo)) public tokenRoyalties;
    mapping(address => RoyaltyInfo) public collectionRoyalties;
    
    function setTokenRoyalty(
        address nftContract,
        uint256 tokenId,
        address[] memory recipients,
        uint256[] memory percentages
    ) external;
    
    function distributeRoyalty(
        address nftContract,
        uint256 tokenId,
        uint256 salePrice
    ) external payable;
}
```

## 🏆 5. StakingPool.sol - NFT Staking

### Features
- **Flexible Rewards**: ERC20 token rewards
- **Lock Periods**: Configurable staking durations
- **Penalty System**: Early withdrawal penalties
- **Pool Management**: Multiple staking pools

```solidity
contract StakingPool {
    struct Pool {
        address rewardToken;
        uint256 rewardRate; // Rewards per second
        uint256 totalStaked;
        uint256 lastUpdateTime;
        uint256 rewardPerTokenStored;
        bool isActive;
    }
    
    struct UserInfo {
        uint256[] stakedTokens;
        uint256 rewardPerTokenPaid;
        uint256 rewards;
        uint256 stakeTime;
    }
    
    function stake(uint256 poolId, uint256[] memory tokenIds) external;
    function unstake(uint256 poolId, uint256[] memory tokenIds) external;
    function claimRewards(uint256 poolId) external;
    function calculateRewards(uint256 poolId, address user) external view returns (uint256);
}
```

## 🔧 Deployment Configuration

### Polygon Mainnet Deployment
```javascript
// hardhat.config.js
module.exports = {
  networks: {
    polygon: {
      url: "https://polygon-rpc.com/",
      accounts: [process.env.DEPLOYER_PRIVATE_KEY],
      gasPrice: 30000000000, // 30 gwei
    },
    mumbai: {
      url: "https://rpc-mumbai.matic.today",
      accounts: [process.env.DEPLOYER_PRIVATE_KEY],
      gasPrice: 1000000000, // 1 gwei
    }
  },
  solidity: {
    version: "0.8.19",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  }
};
```

### Contract Addresses (After Deployment)
```env
# Polygon Mainnet
NFT_COLLECTION_FACTORY=0x...
MARKETPLACE_CONTRACT=0x...
AUCTION_CONTRACT=0x...
ROYALTY_MANAGER=0x...
STAKING_POOL=0x...

# Mumbai Testnet  
MUMBAI_NFT_COLLECTION_FACTORY=0x...
MUMBAI_MARKETPLACE_CONTRACT=0x...
MUMBAI_AUCTION_CONTRACT=0x...
```

## 🔒 Security Considerations

### Access Control
- **Role-based Permissions**: Admin, Operator, Minter roles
- **Multi-signature Wallet**: For admin functions
- **Timelock Contracts**: For critical updates

### Security Patterns
- **Reentrancy Guards**: Prevent reentrancy attacks
- **Pull Over Push**: Users withdraw rather than automatic sends
- **Circuit Breakers**: Emergency pause functionality
- **Input Validation**: Comprehensive parameter checking

### Audit Checklist
- [ ] Reentrancy protection
- [ ] Integer overflow/underflow
- [ ] Access control verification
- [ ] Gas optimization
- [ ] Edge case handling
- [ ] Emergency mechanisms

## 📊 Gas Optimization

### Estimated Gas Costs (Polygon)
| Operation | Gas Estimate | USD Cost (@ $0.001 MATIC) |
|-----------|--------------|---------------------------|
| Mint NFT | 150,000 | $0.15 |
| List Item | 80,000 | $0.08 |
| Buy Item | 120,000 | $0.12 |
| Place Bid | 100,000 | $0.10 |
| End Auction | 200,000 | $0.20 |

### Optimization Techniques
- **Batch Operations**: Mint multiple NFTs in single transaction
- **Packed Structs**: Optimize storage layout
- **Events Over Storage**: Use events for historical data
- **Minimal Proxy Pattern**: Reduce deployment costs

## 🧪 Testing Strategy

### Test Coverage Requirements
- **Unit Tests**: 100% function coverage
- **Integration Tests**: Cross-contract interactions
- **Gas Tests**: Optimize gas usage
- **Security Tests**: Attack vector testing

### Test Categories
```javascript
// Example test structure
describe("NFTCollection", () => {
  describe("Minting", () => {
    it("should mint NFT to specified address");
    it("should fail when max supply reached");
    it("should emit correct events");
  });
  
  describe("Royalties", () => {
    it("should set correct royalty info");
    it("should distribute royalties on secondary sales");
  });
});
```

---

*Smart contracts sẽ được audit bởi third-party security firms trước khi deploy lên mainnet.*