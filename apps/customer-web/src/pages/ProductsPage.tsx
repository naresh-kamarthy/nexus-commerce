import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Grid from "@mui/material/Grid";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import Slider from "@mui/material/Slider";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Chip from "@mui/material/Chip";
import { products, categories, formatINR } from "../data/catalog";
import { ProductCard } from "../components/ui/ProductCard";
import { EmptyState } from "../components/ui/EmptyState";
import { SearchOff } from "@mui/icons-material";
import Button from "@mui/material/Button";

type SortKey = "featured" | "price-asc" | "price-desc" | "rating" | "newest";

export default function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const [sort, setSort] = useState<SortKey>("featured");
  const [maxPrice, setMaxPrice] = useState(30000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(params.get("sale") === "1");

  const category = params.get("category") ?? "all";
  const query = (params.get("q") ?? "").toLowerCase();

  const setCategory = (slug: string) => {
    const next = new URLSearchParams(params);
    if (slug === "all") next.delete("category"); else next.set("category", slug);
    setParams(next);
  };

  const filtered = useMemo(() => {
    let list = [...products];
    if (category !== "all") list = list.filter((p) => p.category.toLowerCase().replace(/\s+/g, "-") === category || p.category === categories.find((c) => c.slug === category)?.name);
    if (query) list = list.filter((p) => `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(query));
    if (onSaleOnly) list = list.filter((p) => p.compareAtPrice);
    if (inStockOnly) list = list.filter((p) => p.inStock);
    list = list.filter((p) => p.price <= maxPrice);
    switch (sort) {
      case "price-asc": list.sort((a, b) => a.price - b.price); break;
      case "price-desc": list.sort((a, b) => b.price - a.price); break;
      case "rating": list.sort((a, b) => b.rating - a.rating); break;
      case "newest": list.sort((a, b) => (b.badge === "NEW" ? 1 : 0) - (a.badge === "NEW" ? 1 : 0)); break;
    }
    return list;
  }, [category, query, sort, maxPrice, inStockOnly, onSaleOnly]);

  const activeCategoryName = category === "all" ? "All products" : categories.find((c) => c.slug === category)?.name ?? category;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>{activeCategoryName}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {filtered.length} products{query && ` for "${params.get("q")}"`}
      </Typography>

      {/* Category chips */}
      <Box sx={{ display: "flex", gap: 1, mb: 3, overflowX: "auto", pb: 0.5 }}>
        {[{ slug: "all", name: "All", emoji: "✨" }, ...categories].map((c) => (
          <Chip
            key={c.slug}
            label={`${c.emoji ?? ""} ${c.name}`}
            onClick={() => setCategory(c.slug)}
            variant={category === c.slug ? "filled" : "outlined"}
            color={category === c.slug ? "primary" : "default"}
            sx={{ fontWeight: 600, flexShrink: 0 }}
          />
        ))}
      </Box>

      <Box sx={{ display: "flex", gap: 4, alignItems: "flex-start" }}>
        {/* Filters */}
        <Box sx={{ width: 240, flexShrink: 0, display: { xs: "none", md: "block" }, position: "sticky", top: 140 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>Filters</Typography>
          <Box sx={{ p: 2, borderRadius: 3, border: 1, borderColor: "divider", bgcolor: "#fff" }}>
            <Typography variant="caption" sx={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Max price</Typography>
            <Slider
              value={maxPrice}
              onChange={(_, v) => setMaxPrice(v as number)}
              min={0}
              max={30000}
              step={500}
              valueLabelDisplay="auto"
              valueLabelFormat={(v) => formatINR(v)}
              sx={{ mt: 1 }}
            />
            <Typography variant="body2" color="text.secondary">Up to {formatINR(maxPrice)}</Typography>
            <DividerLike />
            <FormControlLabel
              control={<Checkbox size="small" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />}
              label={<Typography variant="body2">In stock only</Typography>}
            />
            <FormControlLabel
              control={<Checkbox size="small" checked={onSaleOnly} onChange={(e) => setOnSaleOnly(e.target.checked)} />}
              label={<Typography variant="body2">On sale</Typography>}
            />
            {(inStockOnly || onSaleOnly || maxPrice < 30000) && (
              <Button size="small" sx={{ textTransform: "none", mt: 1 }} onClick={() => { setInStockOnly(false); setOnSaleOnly(false); setMaxPrice(30000); }}>
                Clear filters
              </Button>
            )}
          </Box>
        </Box>

        {/* Grid */}
        <Box sx={{ flexGrow: 1 }}>
          <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 2 }}>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Sort by</InputLabel>
              <Select value={sort} label="Sort by" onChange={(e) => setSort(e.target.value as SortKey)}>
                <MenuItem value="featured">Featured</MenuItem>
                <MenuItem value="newest">Newest</MenuItem>
                <MenuItem value="price-asc">Price: Low → High</MenuItem>
                <MenuItem value="price-desc">Price: High → Low</MenuItem>
                <MenuItem value="rating">Top rated</MenuItem>
              </Select>
            </FormControl>
          </Box>
          {filtered.length === 0 ? (
            <EmptyState
              icon={<SearchOff sx={{ fontSize: 64, color: "text.disabled" }} />}
              title="No products found"
              subtitle="Try adjusting your filters or search terms"
              action={<Button variant="contained" onClick={() => { setParams({}); setMaxPrice(30000); setInStockOnly(false); setOnSaleOnly(false); }}>Clear all</Button>}
            />
          ) : (
            <Grid container spacing={2}>
              {filtered.map((p) => (
                <Grid size={{ xs: 6, sm: 4, md: 3 }} key={p.id}>
                  <ProductCard product={p} />
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      </Box>
    </Container>
  );
}

function DividerLike() {
  return <Box sx={{ borderTop: 1, borderColor: "divider", my: 2 }} />;
}
