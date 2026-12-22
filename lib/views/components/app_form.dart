import 'dart:convert';

import 'package:flutter/material.dart';

class AppFormField {
  const AppFormField({
    required this.name,
    required this.label,
    this.initialValue = '',
    this.obscure = false,
    this.keyboardType,
    this.validator,
    this.matches,
    this.controller,
    this.maxLines = 1,
  });

  /// Key of this value in the map passed to [AppForm.onSubmit].
  final String name;
  final String label;
  final String initialValue;
  final bool obscure;
  final TextInputType? keyboardType;
  final FormFieldValidator<String>? validator;

  /// Name of another field this value must equal.
  final String? matches;

  /// Pass one to change the text from outside the form. Its owner disposes
  /// it, and [initialValue] is then ignored.
  final TextEditingController? controller;
  final int maxLines;

  static String? required(String? value) =>
      (value ?? '').trim().isEmpty ? 'Required' : null;

  static String? email(String? value) =>
      (value ?? '').contains('@') ? null : 'Enter an email';

  /// The server's rule for a new password: 8 characters, and at most 72 bytes.
  static String? newPassword(String? value) {
    final password = value ?? '';
    return password.length < 8 || utf8.encode(password).length > 72
        ? 'Use 8 to 72 characters'
        : null;
  }
}

/// A validated form built from a list of fields.
class AppForm extends StatefulWidget {
  const AppForm({
    super.key,
    required this.fields,
    required this.submitLabel,
    required this.onSubmit,
    this.isBusy = false,
    this.error,
    this.footer,
  });

  final List<AppFormField> fields;
  final String submitLabel;
  final ValueChanged<Map<String, String>> onSubmit;
  final bool isBusy;
  final String? error;

  /// Shown under the submit button, such as a cancel or switch link.
  final Widget? footer;

  @override
  State<AppForm> createState() => _AppFormState();
}

class _AppFormState extends State<AppForm> {
  final _formKey = GlobalKey<FormState>();

  // Kept by name, so values survive when the set of fields changes.
  final _controllers = <String, TextEditingController>{};

  TextEditingController _controller(AppFormField field) {
    final external = field.controller;
    if (external != null) return external;
    return _controllers.putIfAbsent(
      field.name,
      () => TextEditingController(text: field.initialValue),
    );
  }

  @override
  void dispose() {
    for (final controller in _controllers.values) {
      controller.dispose();
    }
    super.dispose();
  }

  void _submit() {
    if (widget.isBusy || !_formKey.currentState!.validate()) return;
    widget.onSubmit({
      for (final field in widget.fields) field.name: _controller(field).text,
    });
  }

  @override
  Widget build(BuildContext context) {
    return Form(
      key: _formKey,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final field in widget.fields)
            TextFormField(
              key: Key(field.name),
              controller: _controller(field),
              obscureText: field.obscure,
              minLines: 1,
              maxLines: field.maxLines,
              autocorrect: !field.obscure,
              keyboardType: field.keyboardType,
              decoration: InputDecoration(labelText: field.label),
              validator: (value) {
                final error = field.validator?.call(value);
                if (error != null || field.matches == null) return error;
                return value == _controllers[field.matches]?.text
                    ? null
                    : 'Does not match';
              },
              textInputAction:
                  field == widget.fields.last
                      ? TextInputAction.done
                      : TextInputAction.next,
              onFieldSubmitted:
                  field == widget.fields.last ? (_) => _submit() : null,
            ),
          const SizedBox(height: 16),
          if (widget.error != null)
            Text(
              widget.error!,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          FilledButton(
            onPressed: widget.isBusy ? null : _submit,
            child: Text(widget.submitLabel),
          ),
          if (widget.footer != null) widget.footer!,
        ],
      ),
    );
  }
}
