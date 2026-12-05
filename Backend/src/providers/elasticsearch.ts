import { Client } from '@elastic/elasticsearch';
import logger from '../config/logger.js';

export default class ElasticsearchProvider {
  private client: Client;

  constructor() {
    this.client = new Client({
      node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
    });
  }

  /**
   * @description index a video in Elasticsearch
   * @param video video object to index
   */
  async indexVideo(video: any) {
    try {
      await this.client.index({
        index: 'videos',
        id: video.id,
        document: {
          title: video.title,
          description: video.description,
          visibility: video.visibility,
          // Temporary metadata can be stored here too
          tempMetadata: video.tempMetadata || {}
        },
      });
      logger.info({ videoId: video.id }, '[Elasticsearch] Video indexed');
    } catch (error) {
      logger.error({ err: error, videoId: video.id }, '[Elasticsearch] Indexing failed');
    }
  }

  /**
   * @description search for videos in Elasticsearch
   * @param query query to search for
   * @param page page number
   * @param limit number of results per page
   * @returns array of videos
   */
  async searchVideos(query: string, page: number = 1, limit: number = 20) {
    try {
      const result = await this.client.search({
        index: 'videos',
        from: (page - 1) * limit,
        size: limit,
        query: {
          bool: {
            must: [
              {
                multi_match: {
                  query,
                  fields: ['title^3', 'description^2', 'tags', 'category', 'channelName^2'],
                  type: 'best_fields',
                  operator: 'and',
                  fuzziness: 'AUTO',
                },
              },
            ],
            filter: [{ term: { visibility: 'PUBLIC' } }],
          },
        },
        sort: [{ createdAt: 'desc' }],
      });

      return result.hits.hits.map((hit: any) => ({
        id: hit._id,
        ...hit._source,
      }));

    } catch (error) {
      logger.error(
        { err: error, query },
        '[Elasticsearch] Search failed'
      );
      return [];
    }
  }
}
