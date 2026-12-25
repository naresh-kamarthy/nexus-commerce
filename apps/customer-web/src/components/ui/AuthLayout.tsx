import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import { AutoAwesome, VerifiedUser, LocalShipping } from "@mui/icons-material";

/** Split-screen auth layout — brand panel left, form right. */
export function AuthLayout({ title, subtitle, children, footer }: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <Box sx={{ display: "flex", minHeight: "calc(100vh - 160px)", bgcolor: "#f6f7fb" }}>
      {/* Brand panel */}
      <Box sx={{
        display: { xs: "none", md: "flex" },
        flex: "0 0 46%",
        background: "linear-gradient(150deg, #1e1b4b 0%, #4f46e5 55%, #0d9488 130%)",
        color: "#fff",
        flexDirection: "column",
        justifyContent: "center",
        p: 8,
        position: "relative",
        overflow: "hidden",
      }}>
        <Box sx={{ position: "absolute", inset: 0, opacity: 0.12, backgroundImage: "radial-gradient(circle at 30% 20%, #fff 0, transparent 45%), radial-gradient(circle at 80% 80%, #fde68a 0, transparent 40%)" }} />
        <Box sx={{ position: "relative" }}>
          <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: "-0.02em", mb: 2 }}>
            Nexus<span style={{ color: "#6ee7b7" }}>Commerce</span>
          </Typography>
          <Typography variant="h6" sx={{ color: "rgba(255,255,255,.85)", fontWeight: 400, mb: 5, maxWidth: 420 }}>
            The intelligent marketplace — where AI meets commerce.
          </Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            {[
              { icon: <AutoAwesome />, t: "AI shopping assistant", s: "Ask anything, get curated answers" },
              { icon: <VerifiedUser />, t: "Verified sellers only", s: "Every store passes KYC + quality checks" },
              { icon: <LocalShipping />, t: "Track everything live", s: "Real-time order & shipment updates" },
            ].map((f) => (
              <Box key={f.t} sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                <Box sx={{ width: 44, height: 44, borderRadius: 2.5, bgcolor: "rgba(255,255,255,.12)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {f.icon}
                </Box>
                <Box>
                  <Typography sx={{ fontWeight: 700 }} variant="body2" >{f.t}</Typography>
                  <Typography variant="caption" sx={{ color: "rgba(255,255,255,.65)" }}>{f.s}</Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>

      {/* Form panel */}
      <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", p: 4 }}>
        <Box sx={{ width: "100%", maxWidth: 420 }}>
          <Card>
            <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
              <Typography variant="h5" sx={{ fontWeight: 800 }}>{title}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, mb: 3 }}>{subtitle}</Typography>
              {children}
            </CardContent>
          </Card>
          <Box sx={{ textAlign: "center", mt: 2 }}>{footer}</Box>
        </Box>
      </Box>
    </Box>
  );
}
