import { BaseEntity } from './baseEntity.js';

/**
 * One screen of the web app. `name` identifies it and `title` is what people
 * see. dateCreated is when it was first shown, dateUpdated when it last was.
 */
export class Page extends BaseEntity {
  static table = 'pages';
  static searchable = ['name', 'title'];
  static fields = { ...BaseEntity.fields, name: 'name', title: 'title' };
}
