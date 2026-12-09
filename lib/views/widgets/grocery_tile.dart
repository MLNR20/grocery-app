import 'package:flutter/material.dart';

import '../../models/grocery_item.dart';
import '../components/product_card.dart';

/// One product in the list. Swipe to delete, tap to mark as bought.
class GroceryTile extends StatelessWidget {
  const GroceryTile({
    super.key,
    required this.item,
    required this.onToggle,
    required this.onDelete,
  });

  final GroceryItem item;
  final VoidCallback onToggle;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;

    return Dismissible(
      key: ValueKey('dismiss-${item.id}'),
      direction: DismissDirection.endToStart,
      onDismissed: (_) => onDelete(),
      background: Container(
        color: colors.error,
        alignment: Alignment.centerRight,
        padding: const EdgeInsets.only(right: 16),
        child: Icon(Icons.delete, color: colors.onError),
      ),
      child: ProductCard(
        name: item.name,
        subtitle: 'Quantity: ${item.quantity}',
        isCrossedOut: item.isBought,
        onTap: onToggle,
        trailing: Checkbox(
          value: item.isBought,
          onChanged: (_) => onToggle(),
        ),
      ),
    );
  }
}
