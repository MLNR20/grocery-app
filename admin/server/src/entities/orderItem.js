import { BaseEntity } from './baseEntity.js';

/** One product on an order, at the price it was ordered for. */
export class OrderItem extends BaseEntity {
  static table = 'order_items';
  static fields = {
    ...BaseEntity.fields,
    orderId: 'order_id',
    productId: 'product_id',
    quantity: 'quantity',
    unitPrice: 'unit_price',
  };

  constructor(row) {
    super(row);
    // pg returns NUMERIC columns as strings.
    this.unitPrice = Number(this.unitPrice);
  }
}
