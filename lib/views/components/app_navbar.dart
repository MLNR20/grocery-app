import 'package:flutter/material.dart';

/// Top bar with a title, bell and profile icons.
class AppNavbar extends StatelessWidget implements PreferredSizeWidget {
  const AppNavbar({
    super.key,
    required this.title,
    required this.onNotifications,
    required this.onProfile,
    this.actions = const [],
  });

  final String title;
  final VoidCallback onNotifications;
  final VoidCallback onProfile;

  /// Extra items for one screen, shown before the bell.
  final List<Widget> actions;

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight);

  @override
  Widget build(BuildContext context) {
    return AppBar(
      title: Text(title),
      actions: [
        ...actions,
        IconButton(
          tooltip: 'Notifications',
          icon: const Icon(Icons.notifications_outlined),
          onPressed: onNotifications,
        ),
        IconButton(
          tooltip: 'Profile',
          icon: const Icon(Icons.account_circle),
          onPressed: onProfile,
        ),
      ],
    );
  }
}
