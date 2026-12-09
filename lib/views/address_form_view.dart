import 'package:flutter/material.dart';
import 'package:latlong2/latlong.dart';
import 'package:provider/provider.dart';

import '../models/address.dart';
import '../viewmodels/address_viewmodel.dart';
import 'app_theme.dart';
import 'components/app_form.dart';
import 'widgets/map_picker.dart';

/// Adds a delivery address, or edits [existing].
class AddressFormView extends StatefulWidget {
  const AddressFormView({super.key, this.existing});

  final Address? existing;

  @override
  State<AddressFormView> createState() => _AddressFormViewState();
}

class _AddressFormViewState extends State<AddressFormView> {
  late final _address = TextEditingController(text: widget.existing?.address);
  late LatLng? _pin = widget.existing?.point;

  /// The last address the map filled in, which a new pin may replace.
  String? _filled;

  /// Found for the pin, but the user had typed something else.
  String? _suggestion;
  String? _note;
  String? _error;
  bool _isLooking = false;
  bool _isSaving = false;
  int _latestLookup = 0;

  @override
  void dispose() {
    _address.dispose();
    super.dispose();
  }

  Future<void> _pick(LatLng point) async {
    final viewModel = context.read<AddressViewModel>();
    final lookup = ++_latestLookup;
    setState(() {
      _pin = point;
      _isLooking = true;
      _note = null;
      _suggestion = null;
    });

    String? found;
    String? note;
    try {
      found = await viewModel.lookup(point);
      if (found == null) note = 'No address found there. Please type it.';
    } catch (_) {
      note = 'Could not look up the address. Please type it.';
    }
    // The pin has moved again, or the screen is gone.
    if (!mounted || lookup != _latestLookup) return;

    setState(() {
      _isLooking = false;
      _note = note;
      if (found == null) return;
      final typed = _address.text.trim();
      if (typed.isEmpty || typed == _filled) {
        _address.text = _filled = found;
      } else {
        _suggestion = found;
      }
    });
  }

  void _removePin() {
    _latestLookup++;
    setState(() {
      _pin = null;
      _isLooking = false;
      _note = null;
      _suggestion = null;
    });
  }

  void _useSuggestion() {
    setState(() {
      _address.text = _filled = _suggestion!;
      _suggestion = null;
    });
  }

  Future<void> _save(Map<String, String> values) async {
    setState(() {
      _isSaving = true;
      _error = null;
    });
    final error = await context.read<AddressViewModel>().save(
      id: widget.existing?.id,
      label: values['label']!.trim(),
      address: values['address']!.trim(),
      point: _pin,
    );
    if (!mounted) return;
    if (error == null) {
      Navigator.pop(context);
    } else {
      setState(() {
        _isSaving = false;
        _error = error;
      });
    }
  }

  static FormFieldValidator<String> _upTo(int length) => (value) {
    if ((value ?? '').trim().length > length) {
      return 'Up to $length characters';
    }
    return AppFormField.required(value);
  };

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(
          widget.existing == null ? 'Add address' : 'Edit address',
        ),
      ),
      body: Padding(
        padding: screenPadding,
        child: LayoutBuilder(
          builder:
              (context, box) => Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Outside the scroll view, so dragging moves the map.
                  SizedBox(
                    height: (box.maxHeight * 0.45).clamp(0, 360),
                    child: MapPicker(pin: _pin, onPicked: _pick),
                  ),
                  Expanded(child: SingleChildScrollView(child: _form())),
                ],
              ),
        ),
      ),
    );
  }

  Widget _form() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Text(
                  _pin == null
                      ? 'Tap the map to drop a pin (optional)'
                      : 'Pin set',
                ),
              ),
            ),
            if (_pin != null)
              TextButton(
                onPressed: _removePin,
                child: const Text('Remove pin'),
              ),
          ],
        ),
        if (_isLooking) const LinearProgressIndicator(),
        if (_note != null) Text(_note!),
        if (_suggestion != null)
          TextButton(
            onPressed: _useSuggestion,
            child: Text('Use "$_suggestion"'),
          ),
        AppForm(
          fields: [
            AppFormField(
              name: 'label',
              label: 'Label, such as Home',
              initialValue: widget.existing?.label ?? '',
              validator: _upTo(50),
            ),
            AppFormField(
              name: 'address',
              label: 'Address',
              controller: _address,
              maxLines: 3,
              validator: _upTo(300),
            ),
          ],
          submitLabel: 'Save address',
          isBusy: _isSaving,
          error: _error,
          onSubmit: _save,
        ),
      ],
    );
  }
}
