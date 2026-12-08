import { Topic, TopicCategory, TopicLevel } from '../types/index.ts';

export interface FilterOptions {
  query?: string;
  category?: TopicCategory;
  level?: TopicLevel | 'all';
}

/**
 * Pure function to filter topics by search query, category, and difficulty level.
 */
export function filterTopics(topics: Topic[], options: FilterOptions): Topic[] {
  const normalizedQuery = (options.query || '').trim().toLowerCase();
  const category = options.category || 'all';
  const level = options.level || 'all';

  return topics.filter(topic => {
    // 1. Level match
    if (level !== 'all' && topic.level !== level) {
      return false;
    }

    // 2. Category match
    if (category !== 'all' && topic.category !== category) {
      return false;
    }

    // 3. Search query match
    if (normalizedQuery) {
      const matchTitle = topic.title.toLowerCase().includes(normalizedQuery);
      const matchDesc = topic.description.toLowerCase().includes(normalizedQuery);
      const matchSnippet = topic.codeSnippet.toLowerCase().includes(normalizedQuery);
      const matchCat = topic.categoryLabel.toLowerCase().includes(normalizedQuery);

      if (!matchTitle && !matchDesc && !matchSnippet && !matchCat) {
        return false;
      }
    }

    return true;
  });
}
