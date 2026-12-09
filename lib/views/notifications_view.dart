import 'package:flutter/material.dart';

import 'components/app_scaffold.dart';

/// Placeholder: nothing produces notifications yet.
class NotificationsView extends StatelessWidget {
  const NotificationsView({super.key});

  @override
  Widget build(BuildContext context) {
    return const AppScaffold(
      title: 'Notifications',
      body: Center(child: Text('No notifications yet')),
    );
  }
}
