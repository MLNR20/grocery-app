import 'package:flutter/material.dart';

class SidebarItem {
  const SidebarItem({
    required this.label,
    required this.icon,
    required this.route,
  });

  final String label;
  final IconData icon;
  final String route;
}

/// Slide-out menu. It only displays what it is given.
class AppSidebar extends StatelessWidget {
  const AppSidebar({
    super.key,
    required this.title,
    required this.subtitle,
    required this.items,
    required this.selectedRoute,
    required this.onSelected,
  });

  final String title;
  final String subtitle;
  final List<SidebarItem> items;
  final String? selectedRoute;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Drawer(
      child: ListView(
        padding: EdgeInsets.zero,
        children: [
          DrawerHeader(
            decoration: BoxDecoration(color: theme.colorScheme.primaryContainer),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                Text(title, style: theme.textTheme.titleLarge),
                Text(subtitle, overflow: TextOverflow.ellipsis),
              ],
            ),
          ),
          for (final item in items)
            ListTile(
              leading: Icon(item.icon),
              title: Text(item.label),
              selected: item.route == selectedRoute,
              onTap: () {
                Navigator.pop(context); // close the drawer
                onSelected(item.route);
              },
            ),
        ],
      ),
    );
  }
}
