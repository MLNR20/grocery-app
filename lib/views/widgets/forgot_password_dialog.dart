import 'package:flutter/material.dart';

import '../components/app_form.dart';

/// Asks for an email address. Pops it, or null when cancelled.
class ForgotPasswordDialog extends StatelessWidget {
  const ForgotPasswordDialog({super.key});

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Reset password'),
      content: SingleChildScrollView(
        child: AppForm(
          fields: const [
            AppFormField(
              name: 'email',
              label: 'Email',
              keyboardType: TextInputType.emailAddress,
              validator: AppFormField.email,
            ),
          ],
          submitLabel: 'Send reset link',
          onSubmit:
              (values) => Navigator.pop<String>(context, values['email']),
          footer: TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
        ),
      ),
    );
  }
}
