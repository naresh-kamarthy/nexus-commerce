import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";

export function SectionHeading({ title, subtitle, action }: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", mb: 3 }}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: "-0.02em" }}>{title}</Typography>
        {subtitle && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{subtitle}</Typography>}
      </Box>
      {action}
    </Box>
  );
}

export function ViewAllLink({ to }: { to: string }) {
  return (
    <Button component={Link} to={to} size="small" sx={{ textTransform: "none", fontWeight: 600 }}>
      View all →
    </Button>
  );
}
