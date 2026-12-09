import 'package:flutter/material.dart';

/// A card for one product. It only displays what it is given.
class ProductCard extends StatelessWidget {
  const ProductCard({
    super.key,
    required this.name,
    required this.subtitle,
    this.image,
    this.trailing,
    this.onTap,
    this.isCrossedOut = false,
  });

  final String name;
  final String subtitle;

  /// A picture of the product. A basket icon is shown without one.
  final ImageProvider? image;

  /// An action such as a checkbox or an "add" button.
  final Widget? trailing;
  final VoidCallback? onTap;
  final bool isCrossedOut;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.symmetric(vertical: 4),
      clipBehavior: Clip.antiAlias,
      child: ListTile(
        onTap: onTap,
        leading: CircleAvatar(
          foregroundImage: image,
          child: const Icon(Icons.shopping_basket_outlined),
        ),
        title: Text(
          name,
          style:
              isCrossedOut
                  ? const TextStyle(decoration: TextDecoration.lineThrough)
                  : null,
        ),
        subtitle: Text(subtitle),
        trailing: trailing,
      ),
    );
  }
}
