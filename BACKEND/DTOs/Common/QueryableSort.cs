using System.Linq.Expressions;

namespace RCS_PanzioProjekt.DTOs.Common
{
    public static class QueryableSort
    {
        public static IOrderedQueryable<T> OrderBy<T, TKey>(
            IQueryable<T> source,
            Expression<Func<T, TKey>> selector,
            bool descending) => descending
                ? source.OrderByDescending(selector)
                : source.OrderBy(selector);

        public static IOrderedQueryable<T> ThenBy<T, TKey>(
            IOrderedQueryable<T> source,
            Expression<Func<T, TKey>> selector,
            bool descending) => descending
                ? source.ThenByDescending(selector)
                : source.ThenBy(selector);
    }
}
