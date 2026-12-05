import VideoRepository from "../repositories/videoRepository.js";
import ChannelRepository from "../repositories/channelRepository.js";

export default class SearchService {
  private videoRepository: VideoRepository;
  private channelRepository: ChannelRepository;

  constructor() {
    this.videoRepository = new VideoRepository();
    this.channelRepository = new ChannelRepository();
  }

  /**
   * @description Search for videos
   * @param query Search query
   * @param options Search options
   * @returns Search results
   */
  async searchVideos(query: string, options: { cursor?: string, limit?: number, sortBy?: string } = {}) {
    return await this.videoRepository.search(query, options);
  }

  /**
   * @description Search for channels
   * @param query Search query
   * @param page Page number
   * @param limit Limit per page
   * @returns Search results
   */
  async searchChannels(query: string, page: number, limit: number) {
    return await this.channelRepository.search(query, page, limit);
  }
}