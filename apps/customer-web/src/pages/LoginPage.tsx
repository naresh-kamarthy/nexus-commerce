import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useLocation, Link } from "react-router-dom";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Alert from "@mui/material/Alert";
import Typography from "@mui/material/Typography";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import { Visibility, VisibilityOff, MailOutlined, LockOutlined } from "@mui/icons-material";
import { api, ApiError } from "../lib/api";
import { useAuthStore, type AuthUser } from "../store/auth";
import { AuthLayout } from "../components/ui/AuthLayout";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(10, "Password must be at least 10 characters"),
});
type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((s) => s.setSession);
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    try {
      const res = await api<{ user: AuthUser; accessToken: string; refreshToken: string }>(
        "/v1/auth/login",
        { body: data, auth: false },
      );
      setSession({ user: res.user, accessToken: res.accessToken, refreshToken: res.refreshToken });
      const from = (location.state as { from?: string } | null)?.from ?? "/";
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : "Login failed");
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue shopping"
      footer={
        <Typography variant="body2" color="text.secondary">
          New to NexusCommerce?{" "}
          <Link to="/register" style={{ color: "inherit", fontWeight: 700 }}>Create an account</Link>
        </Typography>
      }
    >
      <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
        <Controller
          name="email"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Email"
              type="email"
              fullWidth
              required
              error={!!errors.email}
              helperText={errors.email?.message}
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start"><MailOutlined fontSize="small" color="action" /></InputAdornment>,
                },
              }}
            />
          )}
        />
        <Controller
          name="password"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Password"
              type={showPw ? "text" : "password"}
              fullWidth
              required
              error={!!errors.password}
              helperText={errors.password?.message}
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start"><LockOutlined fontSize="small" color="action" /></InputAdornment>,
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton size="small" onClick={() => setShowPw((s) => !s)} edge="end">
                        {showPw ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
          )}
        />
        {serverError && <Alert severity="error" variant="outlined">{serverError}</Alert>}
        <Button type="submit" variant="contained" size="large" disabled={isSubmitting} sx={{ fontWeight: 700, py: 1.5 }}>
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </Box>
    </AuthLayout>
  );
}
