import 'dart:async';

import 'package:signalr_netcore/signalr_client.dart';

import '../config/api_config.dart';

/// SignalR connection that reports live changes to the grocery list.
class GroceryHubService {
  final _changes = StreamController<void>.broadcast();
  final _status = StreamController<bool>.broadcast();

  late final HubConnection _connection = _buildConnection();

  /// Fires when the list changed on the server and should be reloaded.
  Stream<void> get changes => _changes.stream;

  /// true while live updates are connected.
  Stream<bool> get status => _status.stream;

  HubConnection _buildConnection() {
    final connection =
        HubConnectionBuilder()
            .withUrl(ApiConfig.groceryHubUrl)
            .withAutomaticReconnect()
            .build();

    connection.on('GroceriesChanged', (_) => _emitChange());
    connection.onreconnecting(({error}) => _emitStatus(false));
    connection.onreconnected(({connectionId}) {
      _emitStatus(true);
      // Changes may have been missed while disconnected.
      _emitChange();
    });
    connection.onclose(({error}) => _emitStatus(false));
    return connection;
  }

  /// Does nothing if already connected or connecting.
  Future<void> connect() async {
    if (_connection.state != HubConnectionState.Disconnected) return;
    await _connection.start();
    _emitStatus(true);
  }

  Future<void> dispose() async {
    await _connection.stop();
    await _changes.close();
    await _status.close();
  }

  void _emitChange() {
    if (!_changes.isClosed) _changes.add(null);
  }

  void _emitStatus(bool connected) {
    if (!_status.isClosed) _status.add(connected);
  }
}
