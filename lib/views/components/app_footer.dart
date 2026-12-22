import 'package:flutter/material.dart';

class FooterItem {
  const FooterItem({
    required this.label,
    required this.icon,
    required this.route,
  });

  final String label;
  final IconData icon;
  final String route;
}

/// Bar of main destinations along the bottom. It only displays what it is
/// given.
class AppFooter extends StatelessWidget {
  const AppFooter({
    super.key,
    required this.items,
    required this.selectedRoute,
    required this.onSelected,
  });

  final List<FooterItem> items;
  final String? selectedRoute;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    final selected = items.indexWhere((item) => item.route == selectedRoute);

    return NavigationBar(
      selectedIndex: selected < 0 ? 0 : selected,
      onDestinationSelected: (index) => onSelected(items[index].route),
      destinations: [
        for (final item in items)
          NavigationDestination(icon: Icon(item.icon), label: item.label),
      ],
    );
  }
}
