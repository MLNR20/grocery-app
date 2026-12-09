import 'package:latlong2/latlong.dart';

import 'base_entity.dart';

/// Somewhere the signed-in user wants orders delivered.
class Address extends BaseEntity<int> {
  Address.fromJson(super.json)
    : label = json['label'] as String,
      address = json['address'] as String,
      point = _point(json['latitude'], json['longitude']),
      super.fromJson();

  /// Short name, such as "Home".
  final String label;
  final String address;

  /// The map pin, if the user dropped one.
  final LatLng? point;

  static LatLng? _point(Object? latitude, Object? longitude) =>
      latitude is num && longitude is num
          ? LatLng(latitude.toDouble(), longitude.toDouble())
          : null;
}
