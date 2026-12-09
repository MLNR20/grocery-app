import 'base_entity.dart';

class Product extends BaseEntity<int> {
  Product.fromJson(super.json)
    : name = json['name'] as String,
      category = json['category'] as String,
      unit = json['unit'] as String,
      super.fromJson();

  final String name;
  final String category;

  /// Pack size, such as "1 L".
  final String unit;
}
