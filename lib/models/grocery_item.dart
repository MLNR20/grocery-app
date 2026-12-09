class GroceryItem {
  const GroceryItem({
    required this.id,
    required this.name,
    this.quantity = 1,
    this.isBought = false,
  });

  final int id;
  final String name;
  final int quantity;
  final bool isBought;

  factory GroceryItem.fromJson(Map<String, dynamic> json) {
    return GroceryItem(
      id: json['id'] as int,
      name: json['name'] as String,
      quantity: json['quantity'] as int? ?? 1,
      isBought: json['isBought'] as bool? ?? false,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'quantity': quantity,
      'isBought': isBought,
    };
  }

  GroceryItem copyWith({String? name, int? quantity, bool? isBought}) {
    return GroceryItem(
      id: id,
      name: name ?? this.name,
      quantity: quantity ?? this.quantity,
      isBought: isBought ?? this.isBought,
    );
  }
}
