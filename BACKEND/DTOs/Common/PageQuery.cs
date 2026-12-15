using System.ComponentModel.DataAnnotations;

namespace RCS_PanzioProjekt.DTOs.Common
{
    public class PageQuery
    {
        [Range(1, 1_000_000)]
        public int Page { get; set; } = 1;

        [Range(1, 100)]
        public int PageSize { get; set; } = 10;

        [Required, RegularExpression("^[a-zA-Z]+$")]
        public string SortBy { get; set; } = "id";

        [Required, RegularExpression("^(asc|desc)$", MatchTimeoutInMilliseconds = 1000)]
        public string SortDirection { get; set; } = "asc";

        [MaxLength(100)]
        public string? Search { get; set; }

        public bool IsDescending => SortDirection.Equals("desc", StringComparison.OrdinalIgnoreCase);
    }
}
