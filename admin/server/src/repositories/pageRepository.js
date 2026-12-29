import { Page } from '../entities/page.js';
import { EntityRepository } from './entityRepository.js';

// Anyone can report a page, so the table stops taking new names at this many.
export const MAX_PAGES = 200;

class PageRepository extends EntityRepository {
  constructor() {
    super(Page);
  }

  /**
   * Adds the page, or if its name is already there, only notes that it was
   * shown again. A deactivated page stays deactivated.
   */
  async record({ name, title }) {
    await this.db.query(
      `INSERT INTO pages (name, title)
       SELECT $1::text, $2::text
       WHERE (SELECT count(*) FROM pages) < $3
          OR EXISTS (SELECT 1 FROM pages WHERE name = $1)
       ON CONFLICT (name)
       DO UPDATE SET title = EXCLUDED.title, date_updated = now()`,
      [name, title, MAX_PAGES],
    );
  }
}

export const pageRepository = new PageRepository();
