import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/audit_log.dart';
import '../services/audit_log_service.dart';
import '../viewmodels/audit_log_viewmodel.dart';
import '../viewmodels/auth_viewmodel.dart';
import 'components/app_scaffold.dart';

/// Read-only: who changed what, newest first. For admins; the server refuses
/// everyone else.
class AuditLogView extends StatelessWidget {
  const AuditLogView({super.key});

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthViewModel>().user;

    if (user == null || !user.role.isAdmin) {
      return const AppScaffold(
        title: 'Audit log',
        body: Center(child: Text('Only admins can see the audit log')),
      );
    }

    return ChangeNotifierProvider(
      // A different account starts afresh.
      key: ValueKey(user.id),
      create:
          (context) =>
              AuditLogViewModel(context.read<AuditLogService>())..load(),
      child: const AppScaffold(title: 'Audit log', body: _Log()),
    );
  }
}

class _Log extends StatefulWidget {
  const _Log();

  @override
  State<_Log> createState() => _LogState();
}

class _LogState extends State<_Log> {
  final _search = TextEditingController();
  Timer? _typing;

  @override
  void dispose() {
    _typing?.cancel();
    _search.dispose();
    super.dispose();
  }

  // Waits for a pause in typing, so each letter is not a request.
  void _searchSoon(String text) {
    _typing?.cancel();
    final viewModel = context.read<AuditLogViewModel>();
    _typing = Timer(
      const Duration(milliseconds: 400),
      () => viewModel.setSearch(text),
    );
    // Shows or hides the clear button.
    setState(() {});
  }

  void _clearSearch() {
    _typing?.cancel();
    _search.clear();
    context.read<AuditLogViewModel>().setSearch('');
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final viewModel = context.watch<AuditLogViewModel>();

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 4),
          child: TextField(
            controller: _search,
            textInputAction: TextInputAction.search,
            onChanged: _searchSoon,
            decoration: InputDecoration(
              hintText: 'Search action, resource, record or IP',
              prefixIcon: const Icon(Icons.search),
              suffixIcon:
                  _search.text.isEmpty
                      ? null
                      : IconButton(
                        tooltip: 'Clear search',
                        icon: const Icon(Icons.clear),
                        onPressed: _clearSearch,
                      ),
            ),
          ),
        ),
        if (viewModel.isLoading) const LinearProgressIndicator(),
        Expanded(
          child: RefreshIndicator(
            onRefresh: viewModel.load,
            child: _buildList(viewModel),
          ),
        ),
        if (viewModel.totalPages > 1) _Pager(viewModel: viewModel),
      ],
    );
  }

  Widget _buildList(AuditLogViewModel viewModel) {
    final entries = viewModel.entries;
    // Always scrollable, so pull-to-refresh works on a short list.
    const physics = AlwaysScrollableScrollPhysics();

    if (entries.isEmpty) {
      return ListView(
        physics: physics,
        children: [
          if (!viewModel.isLoading)
            Padding(
              padding: const EdgeInsets.all(32),
              child: Column(
                children: [
                  Text(
                    viewModel.error ??
                        (viewModel.search.isEmpty
                            ? 'Nothing logged yet'
                            : 'Nothing matches your search'),
                  ),
                  if (viewModel.error != null)
                    TextButton(
                      onPressed: viewModel.load,
                      child: const Text('Retry'),
                    ),
                ],
              ),
            ),
        ],
      );
    }

    return ListView.builder(
      // A new page or search starts at the top, with every entry closed.
      key: ValueKey('${viewModel.page} ${viewModel.search}'),
      physics: physics,
      itemCount: entries.length,
      itemBuilder:
          (context, index) =>
              _Entry(key: ValueKey(entries[index].id), entry: entries[index]),
    );
  }
}

/// One logged request. Opening it shows the rest of what was kept.
class _Entry extends StatelessWidget {
  const _Entry({super.key, required this.entry});

  final AuditLog entry;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final dates = MaterialLocalizations.of(context);
    final local = entry.dateCreated.toLocal();
    final when =
        '${dates.formatMediumDate(local)}, '
        '${dates.formatTimeOfDay(TimeOfDay.fromDateTime(local))}';
    final record = entry.entityId == null ? '' : ' #${entry.entityId}';

    final details = {
      if (entry.user != null) 'Email': entry.user!.email,
      'Request': '${entry.method} ${entry.path}',
      if (entry.fields.isNotEmpty) 'Fields sent': entry.fields.join(', '),
      'Result': '${entry.statusCode} in ${entry.durationMs} ms',
      if (entry.ip != null) 'IP': entry.ip!,
      if (entry.userAgent != null) 'Device': entry.userAgent!,
    };

    return Card(
      child: ExpansionTile(
        shape: const Border(),
        leading: Icon(
          entry.failed ? Icons.error_outline : Icons.check_circle_outline,
          color: entry.failed ? colors.error : colors.primary,
          semanticLabel: entry.failed ? 'Failed' : 'Succeeded',
        ),
        title: Text('${entry.action} · ${entry.resource}$record'),
        subtitle: Text('${entry.user?.fullName ?? 'Not signed in'}\n$when'),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        expandedCrossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (final detail in details.entries)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text('${detail.key}: ${detail.value}'),
            ),
        ],
      ),
    );
  }
}

class _Pager extends StatelessWidget {
  const _Pager({required this.viewModel});

  final AuditLogViewModel viewModel;

  @override
  Widget build(BuildContext context) {
    final page = viewModel.page;

    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        IconButton(
          tooltip: 'Newer entries',
          icon: const Icon(Icons.chevron_left),
          onPressed: page > 1 ? () => viewModel.showPage(page - 1) : null,
        ),
        Text('Page $page of ${viewModel.totalPages}'),
        IconButton(
          tooltip: 'Older entries',
          icon: const Icon(Icons.chevron_right),
          onPressed:
              page < viewModel.totalPages
                  ? () => viewModel.showPage(page + 1)
                  : null,
        ),
      ],
    );
  }
}
