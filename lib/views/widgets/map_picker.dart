import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

/// An OpenStreetMap map where a tap drops a pin. Free, with no API key.
///
/// The public tile server is meant for light use. A busy app needs its own
/// tile provider: https://operations.osmfoundation.org/policies/tiles/
class MapPicker extends StatelessWidget {
  const MapPicker({super.key, required this.pin, required this.onPicked});

  final LatLng? pin;
  final ValueChanged<LatLng> onPicked;

  /// Where the map opens when there is no pin yet (Manila).
  static const defaultCenter = LatLng(14.5995, 120.9842);

  @override
  Widget build(BuildContext context) {
    return FlutterMap(
      options: MapOptions(
        initialCenter: pin ?? defaultCenter,
        initialZoom: pin == null ? 12 : 17,
        // No rotation: north stays up.
        interactionOptions: const InteractionOptions(
          flags: InteractiveFlag.all & ~InteractiveFlag.rotate,
        ),
        onTap: (_, point) => onPicked(point),
      ),
      children: [
        TileLayer(
          urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          // Android and iOS send this to the tile server. Use your own app ID
          // before releasing.
          userAgentPackageName: 'address_picker',
        ),
        if (pin != null)
          MarkerLayer(
            markers: [
              Marker(
                point: pin!,
                width: 40,
                height: 40,
                // The bottom of the icon sits on the point.
                alignment: Alignment.topCenter,
                child: Icon(
                  Icons.location_pin,
                  size: 40,
                  color: Theme.of(context).colorScheme.error,
                ),
              ),
            ],
          ),
        const SimpleAttributionWidget(
          source: Text('OpenStreetMap contributors'),
        ),
      ],
    );
  }
}
