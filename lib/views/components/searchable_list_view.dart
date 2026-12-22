import 'package:flutter/material.dart';

/// A scrolling list with a search box above it, for items of any type.
///
/// Say how to turn an item into the text a search looks in ([searchText]) and
/// how to draw one ([itemBuilder]). A search keeps the items whose text holds
/// what was typed, ignoring capitals.
class SearchableListView<T> extends StatefulWidget {
  const SearchableListView({
    super.key,
    required this.items,
    required this.searchText,
    required this.itemBuilder,
    this.searchHint = 'Search',
    this.emptyMessage = 'Nothing here yet',
    this.noMatchMessage = 'Nothing matches your search',
    this.onRefresh,
  });

  final List<T> items;
  final String Function(T item) searchText;
  final Widget Function(BuildContext context, T item) itemBuilder;
  final String searchHint;

  /// Shown when there are no items at all. Null shows nothing, such as while
  /// the items are still loading.
  final String? emptyMessage;

  /// Shown when items exist but none match the search.
  final String noMatchMessage;

  /// Adds pull-to-refresh when given.
  final Future<void> Function()? onRefresh;

  @override
  State<SearchableListView<T>> createState() => _SearchableListViewState<T>();
}

class _SearchableListViewState<T> extends State<SearchableListView<T>> {
  final _controller = TextEditingController();

  @override
  void initState() {
    super.initState();
    _controller.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  List<T> _matches(String query) {
    if (query.isEmpty) return widget.items;
    return widget.items
        .where((item) => widget.searchText(item).toLowerCase().contains(query))
        .toList();
  }

  @override
  Widget build(BuildContext context) {
    final query = _controller.text.trim().toLowerCase();
    final shown = _matches(query);

    // Always scrollable, so pull-to-refresh works on an empty list too.
    const physics = AlwaysScrollableScrollPhysics();
    final Widget list;
    if (shown.isEmpty) {
      final message =
          widget.items.isEmpty ? widget.emptyMessage : widget.noMatchMessage;
      list = ListView(
        physics: physics,
        children: [
          if (message != null)
            Padding(
              padding: const EdgeInsets.all(32),
              child: Center(child: Text(message)),
            ),
        ],
      );
    } else {
      list = ListView.builder(
        physics: physics,
        itemCount: shown.length,
        itemBuilder: (context, index) => widget.itemBuilder(context, shown[index]),
      );
    }

    final onRefresh = widget.onRefresh;
    return Column(
      children: [
        // Nothing to search until there is something in the list.
        if (widget.items.isNotEmpty || query.isNotEmpty)
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
            child: TextField(
              controller: _controller,
              textInputAction: TextInputAction.search,
              decoration: InputDecoration(
                hintText: widget.searchHint,
                prefixIcon: const Icon(Icons.search),
                suffixIcon:
                    _controller.text.isEmpty
                        ? null
                        : IconButton(
                          tooltip: 'Clear search',
                          icon: const Icon(Icons.clear),
                          onPressed: _controller.clear,
                        ),
              ),
            ),
          ),
        Expanded(
          child:
              onRefresh == null
                  ? list
                  : RefreshIndicator(onRefresh: onRefresh, child: list),
        ),
      ],
    );
  }
}
