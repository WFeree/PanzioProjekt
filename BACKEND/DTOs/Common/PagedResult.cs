using Microsoft.EntityFrameworkCore;

namespace RCS_PanzioProjekt.DTOs.Common
{
    public class PagedResult<T>
    {
        public required IReadOnlyList<T> Items { get; init; }
        public required int Page { get; init; }
        public required int PageSize { get; init; }
        public required int TotalCount { get; init; }
        public required int TotalPages { get; init; }
        public required string SortBy { get; init; }
        public required string SortDirection { get; init; }
    }

    public static class PagedResults
    {
        public static async Task<PagedResult<T>> FromQueryAsync<T>(
            IQueryable<T> query,
            PageQuery pageQuery,
            CancellationToken cancellationToken)
        {
            var totalCount = await query.CountAsync(cancellationToken);
            var totalPages = (int)Math.Ceiling(totalCount / (double)pageQuery.PageSize);
            var page = totalPages == 0 ? 1 : Math.Min(pageQuery.Page, totalPages);
            var items = await query
                .Skip((page - 1) * pageQuery.PageSize)
                .Take(pageQuery.PageSize)
                .ToListAsync(cancellationToken);

            return new PagedResult<T>
            {
                Items = items,
                Page = page,
                PageSize = pageQuery.PageSize,
                TotalCount = totalCount,
                TotalPages = totalPages,
                SortBy = pageQuery.SortBy,
                SortDirection = pageQuery.SortDirection
            };
        }
    }
}
