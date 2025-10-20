// IPFS Service - Decentralized storage for NFT media and metadata
// import { create as createIPFS, IPFSHTTPClient } from 'ipfs-http-client';
import PinataSDK from '@pinata/sdk';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { nftLogger } from '../config/logger';
import config from '../config';

// Types
interface UploadResult {
  hash: string;
  url: string;
  gateway: string;
  size: number;
  pinned: boolean;
}

interface MediaMetadata {
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  width?: number;
  height?: number;
  duration?: number;
  format?: string;
  hash?: string;
}

interface IPFSUploadOptions {
  pin?: boolean;
  generateThumbnail?: boolean;
  thumbnailSize?: { width: number; height: number };
  extractMetadata?: boolean;
}

class IPFSService {
  private static instance: IPFSService;
  // private ipfsClient: IPFSHTTPClient | null = null;
  private pinata: PinataSDK | null = null;
  private isInitialized = false;

  private constructor() {}

  public static getInstance(): IPFSService {
    if (!IPFSService.instance) {
      IPFSService.instance = new IPFSService();
    }
    return IPFSService.instance;
  }

  // Initialize IPFS connections
  public async initialize(): Promise<void> {
    try {
      // Initialize IPFS HTTP Client - Temporarily disabled due to ESM/CommonJS conflict
      // if (config.IPFS_NODE_URL) {
      //   this.ipfsClient = createIPFS({
      //     url: config.IPFS_NODE_URL,
      //     timeout: 60000
      //   });

      //   // Test IPFS connection
      //   const version = await this.ipfsClient.version();
      //   nftLogger.info('IPFS client initialized', { version: version.version });
      // }

      // Initialize Pinata SDK
      if (config.PINATA_API_KEY && config.PINATA_SECRET_API_KEY) {
        this.pinata = new PinataSDK(
          config.PINATA_API_KEY,
          config.PINATA_SECRET_API_KEY
        );

        // Test Pinata connection
        const testAuth = await this.pinata.testAuthentication();
        nftLogger.info('Pinata SDK initialized', { authenticated: testAuth.authenticated });
      }

      this.isInitialized = true;
      nftLogger.info('IPFS Service initialized successfully (Pinata only)');
    } catch (error) {
      nftLogger.error('Failed to initialize IPFS Service', error);
      throw error;
    }
  }

  // Upload file to IPFS
  public async uploadFile(
    filepath: string, 
    options: IPFSUploadOptions = {}
  ): Promise<UploadResult> {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      if (!fs.existsSync(filepath)) {
        throw new Error(`File not found: ${filepath}`);
      }

      const fileBuffer = fs.readFileSync(filepath);
      const filename = path.basename(filepath);
      const stats = fs.statSync(filepath);

      // Upload to IPFS
      let hash: string;
      let pinned = false;

      if (this.pinata && options.pin !== false) {
        // Use Pinata for pinning
        const result = await this.pinata.pinFileToIPFS(fs.createReadStream(filepath), {
          pinataMetadata: {
            name: filename
          }
        });
        hash = result.IpfsHash;
        pinned = true;
        
        nftLogger.info('File uploaded and pinned via Pinata', {
          filename,
          hash,
          size: stats.size
        });
      } else {
        throw new Error('Pinata connection not available');
      }

      return {
        hash,
        url: `ipfs://${hash}`,
        gateway: `${config.IPFS_GATEWAY_URL}/ipfs/${hash}`,
        size: stats.size,
        pinned
      };
    } catch (error) {
      nftLogger.error('Failed to upload file to IPFS', error);
      throw error;
    }
  }

  // Upload JSON metadata to IPFS
  public async uploadJSON(
    metadata: any, 
    filename: string = 'metadata.json',
    options: IPFSUploadOptions = {}
  ): Promise<UploadResult> {
    try {
      const jsonString = JSON.stringify(metadata, null, 2);
      const buffer = Buffer.from(jsonString, 'utf8');

      let hash: string;
      let pinned = false;

      if (this.pinata && options.pin !== false) {
        // Use Pinata for JSON upload
        const result = await this.pinata.pinJSONToIPFS(metadata, {
          pinataMetadata: {
            name: filename
          }
        });
        hash = result.IpfsHash;
        pinned = true;
      } else {
        throw new Error('Pinata connection not available');
      }

      nftLogger.info('JSON metadata uploaded to IPFS', {
        filename,
        hash,
        size: buffer.length,
        pinned
      });

      return {
        hash,
        url: `ipfs://${hash}`,
        gateway: `${config.IPFS_GATEWAY_URL}/ipfs/${hash}`,
        size: buffer.length,
        pinned
      };
    } catch (error) {
      nftLogger.error('Failed to upload JSON to IPFS', error);
      throw error;
    }
  }

  // Generate and upload thumbnail
  public async generateAndUploadThumbnail(
    originalFilepath: string,
    options: { width?: number; height?: number } = {}
  ): Promise<UploadResult | null> {
    try {
      const { width = 300, height = 300 } = options;
      const ext = path.extname(originalFilepath).toLowerCase();
      
      // Only generate thumbnails for images
      if (!['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext)) {
        return null;
      }

      const originalFilename = path.basename(originalFilepath, ext);
      const thumbnailPath = path.join(
        path.dirname(originalFilepath),
        `${originalFilename}_thumb_${width}x${height}.jpg`
      );

      // Generate thumbnail using Sharp
      await sharp(originalFilepath)
        .resize(width, height, {
          fit: 'cover',
          position: 'center'
        })
        .jpeg({ quality: 85 })
        .toFile(thumbnailPath);

      // Upload thumbnail to IPFS
      const result = await this.uploadFile(thumbnailPath, { pin: true });

      // Clean up temporary thumbnail file
      fs.unlinkSync(thumbnailPath);

      nftLogger.info('Thumbnail generated and uploaded', {
        original: originalFilepath,
        thumbnail: result.hash,
        size: `${width}x${height}`
      });

      return result;
    } catch (error) {
      nftLogger.error('Failed to generate thumbnail', error);
      return null;
    }
  }

  // Extract media metadata
  public async extractMediaMetadata(filepath: string): Promise<MediaMetadata> {
    try {
      const stats = fs.statSync(filepath);
      const ext = path.extname(filepath).toLowerCase();
      
      const metadata: MediaMetadata = {
        filename: path.basename(filepath),
        originalName: path.basename(filepath),
        mimetype: this.getMimeType(ext),
        size: stats.size,
        format: ext.substring(1)
      };

      // Extract image metadata
      if (['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext)) {
        try {
          const imageMetadata = await sharp(filepath).metadata();
          metadata.width = imageMetadata.width;
          metadata.height = imageMetadata.height;
        } catch (error) {
          nftLogger.warn('Failed to extract image metadata', error);
        }
      }

      // For video/audio files, you would use ffprobe or similar tools
      // This is a placeholder for media metadata extraction
      if (['.mp4', '.avi', '.mov', '.webm'].includes(ext)) {
        // TODO: Implement video metadata extraction
        metadata.duration = 0; // Placeholder
      }

      if (['.mp3', '.wav', '.flac', '.aac'].includes(ext)) {
        // TODO: Implement audio metadata extraction
        metadata.duration = 0; // Placeholder
      }

      return metadata;
    } catch (error) {
      nftLogger.error('Failed to extract media metadata', error);
      throw error;
    }
  }

  // Create complete NFT metadata
  public async createNFTMetadata(
    name: string,
    description: string,
    mediaHash: string,
    attributes: any[] = [],
    thumbnailHash?: string
  ): Promise<any> {
    const metadata: any = {
      name,
      description,
      image: `ipfs://${mediaHash}`,
      external_url: `${config.IPFS_GATEWAY_URL}/ipfs/${mediaHash}`,
      attributes,
      properties: {
        created_by: 'NFT Service',
        created_at: new Date().toISOString()
      }
    };

    // Add animation_url for videos/audio
    const ext = path.extname(name).toLowerCase();
    if (['.mp4', '.avi', '.mov', '.webm', '.mp3', '.wav'].includes(ext)) {
      metadata.animation_url = `ipfs://${mediaHash}`;
    }

    // Add thumbnail if available
    if (thumbnailHash) {
      metadata.image = `ipfs://${thumbnailHash}`;
      metadata.media_url = `ipfs://${mediaHash}`;
    }

    return metadata;
  }

  // Pin existing hash
  public async pinHash(hash: string): Promise<boolean> {
    try {
      if (this.pinata) {
        await this.pinata.pinByHash(hash);
        nftLogger.info('Hash pinned via Pinata', { hash });
        return true;
      }
      return false;
    } catch (error) {
      nftLogger.error('Failed to pin hash', error);
      return false;
    }
  }

  // Unpin hash
  public async unpinHash(hash: string): Promise<boolean> {
    try {
      if (this.pinata) {
        await this.pinata.unpin(hash);
        nftLogger.info('Hash unpinned via Pinata', { hash });
        return true;
      }
      return false;
    } catch (error) {
      nftLogger.error('Failed to unpin hash', error);
      return false;
    }
  }

  // Get file from IPFS via gateway
  public async getFile(hash: string): Promise<Buffer> {
    try {
      // Use HTTP request to gateway since direct IPFS client is disabled
      const gatewayUrl = `${config.IPFS_GATEWAY_URL}/ipfs/${hash}`;
      
      // Use native fetch or http module
      const response = await fetch(gatewayUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.statusText}`);
      }
      
      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (error) {
      nftLogger.error('Failed to get file from IPFS gateway', error);
      throw error;
    }
  }

  // Check if service is available
  public isAvailable(): boolean {
    return this.isInitialized && this.pinata !== null;
  }

  // Get service status
  public getStatus(): any {
    return {
      initialized: this.isInitialized,
      ipfsClient: false, // Temporarily disabled
      pinata: this.pinata !== null,
      available: this.isAvailable()
    };
  }

  // Private helper methods
  private getMimeType(ext: string): string {
    const mimeTypes: { [key: string]: string } = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.mp4': 'video/mp4',
      '.avi': 'video/x-msvideo',
      '.mov': 'video/quicktime',
      '.webm': 'video/webm',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.flac': 'audio/flac',
      '.aac': 'audio/aac',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.obj': 'model/obj',
      '.fbx': 'model/fbx',
      '.gltf': 'model/gltf+json'
    };
    
    return mimeTypes[ext] || 'application/octet-stream';
  }
}

// Export singleton instance
const ipfsService = IPFSService.getInstance();
export default ipfsService;