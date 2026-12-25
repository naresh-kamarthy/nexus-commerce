import { Link } from "react-router-dom";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardActionArea from "@mui/material/CardActionArea";
import Chip from "@mui/material/Chip";
import Rating from "@mui/material/Rating";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import { Favorite, FavoriteBorder, AddShoppingCart } from "@mui/icons-material";
import type { Product } from "../../data/catalog";
import { formatINR } from "../../data/catalog";
import { useCartStore } from "../../store/cart";
import { useWishlistStore } from "../../store/wishlist";

/** Gradient "photo" tile — replaced by real <img> when catalog API lands. */
export function ProductMedia({ hue, emoji = "📦", tall = false }: { hue: number; emoji?: string; tall?: boolean }) {
  return (
    <Box
      className="product-media"
      sx={{
        position: "relative",
        height: tall ? 320 : 200,
        background: `linear-gradient(135deg, hsl(${hue} 70% 96%), hsl(${(hue + 40) % 360} 65% 90%))`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <Typography sx={{ fontSize: tall ? 96 : 64, filter: "drop-shadow(0 8px 16px rgba(0,0,0,.12))", userSelect: "none" }}>
        {emoji}
      </Typography>
    </Box>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const add = useCartStore((s) => s.add);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wished = useWishlistStore((s) => s.has(product.id));
  const toggleWish = useWishlistStore((s) => s.toggle);

  const discount = product.compareAtPrice
    ? Math.round((1 - product.price / product.compareAtPrice) * 100)
    : 0;

  return (
    <Card className="product-card" sx={{ height: "100%", display: "flex", flexDirection: "column", position: "relative" }}>
      <CardActionArea component={Link} to={`/product/${product.slug}`} sx={{ textAlign: "left", flexGrow: 1, display: "flex", flexDirection: "column" }}>
        <Box sx={{ position: "relative" }}>
          <ProductMedia hue={product.hue} />
          <Box sx={{ position: "absolute", top: 10, left: 10, display: "flex", gap: 0.75 }}>
            {product.badge && (
              <Chip
                size="small"
                label={product.badge}
                sx={{
                  height: 22, fontSize: "0.65rem", fontWeight: 800, color: "#fff",
                  bgcolor: product.badge === "SALE" ? "error.main" : product.badge === "NEW" ? "success.main" : "primary.main",
                }}
              />
            )}
            {discount > 0 && (
              <Chip size="small" label={`${discount}% OFF`} sx={{ height: 22, fontSize: "0.65rem", fontWeight: 800, bgcolor: "#0f172a", color: "#fbbf24" }} />
            )}
          </Box>
          {!product.inStock && (
            <Box sx={{ position: "absolute", inset: 0, bgcolor: "rgba(255,255,255,.72)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Chip label="Out of stock" color="default" sx={{ fontWeight: 700 }} />
            </Box>
          )}
        </Box>
        <CardContent sx={{ flexGrow: 1, width: "100%", pb: "12px !important" }}>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {product.brand}
          </Typography>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600,  mt: 0.25, minHeight: "2.4em" }}>
            {product.name}
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
            <Rating value={product.rating} precision={0.1} size="small" readOnly />
            <Typography variant="caption" color="text.secondary">({product.reviewCount.toLocaleString("en-IN")})</Typography>
          </Box>
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mt: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, color: "primary.main" }}>
              {formatINR(product.price)}
            </Typography>
            {product.compareAtPrice && (
              <Typography variant="body2" sx={{ color: "text.secondary", textDecoration: "line-through" }}>
                {formatINR(product.compareAtPrice)}
              </Typography>
            )}
          </Box>
        </CardContent>
      </CardActionArea>

      {/* Quick actions */}
      <Box sx={{ position: "absolute", top: 10, right: 10, display: "flex", flexDirection: "column", gap: 0.75 }}>
        <IconButton
          size="small"
          onClick={(e) => { e.preventDefault(); toggleWish({ productId: product.id, slug: product.slug, name: product.name, price: product.price, hue: product.hue }); }}
          sx={{ bgcolor: "rgba(255,255,255,.9)", "&:hover": { bgcolor: "#fff" }, color: wished ? "error.main" : "text.secondary" }}
        >
          {wished ? <Favorite fontSize="small" /> : <FavoriteBorder fontSize="small" />}
        </IconButton>
      </Box>
      <Box sx={{ px: 2, pb: 2 }}>
        <IconButton
          size="small"
          disabled={!product.inStock}
          onClick={(e) => {
            e.preventDefault();
            add(product);
            openDrawer();
          }}
          sx={{
            width: "100%", borderRadius: 2, py: 0.75,
            bgcolor: "primary.main", color: "#fff",
            "&:hover": { bgcolor: "primary.dark" },
            "&.Mui-disabled": { bgcolor: "action.disabledBackground" },
          }}
        >
          <AddShoppingCart fontSize="small" sx={{ mr: 0.5 }} /> Add to Cart
        </IconButton>
      </Box>
    </Card>
  );
}
