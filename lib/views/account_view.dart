import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/user.dart';
import '../viewmodels/auth_viewmodel.dart';
import 'components/app_scaffold.dart';
import 'widgets/login_form.dart';

/// Shows the sign-in form, or the account details once signed in.
class AccountView extends StatelessWidget {
  const AccountView({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthViewModel>();
    final user = auth.user;

    return AppScaffold(
      title: 'Account',
      body:
          user == null
              ? const LoginForm()
              : RefreshIndicator(
                onRefresh: auth.reload,
                child: _Profile(user: user, onSignOut: auth.logout),
              ),
    );
  }
}

class _Profile extends StatelessWidget {
  const _Profile({required this.user, required this.onSignOut});

  final User user;
  final VoidCallback onSignOut;

  @override
  Widget build(BuildContext context) {
    final dates = MaterialLocalizations.of(context);
    String format(DateTime date) => dates.formatMediumDate(date.toLocal());

    final rows = {
      'First name': user.firstName,
      'Last name': user.lastName,
      'Email': user.email,
      'Role': user.role.name,
      'Date created': format(user.dateCreated),
      'Date updated': format(user.dateUpdated),
      'Active': user.isActive ? 'Yes' : 'No',
    };

    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      children: [
        for (final row in rows.entries)
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(row.key),
            subtitle: Text(row.value),
          ),
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 12),
          child: OutlinedButton(
            onPressed: onSignOut,
            child: const Text('Sign out'),
          ),
        ),
      ],
    );
  }
}
