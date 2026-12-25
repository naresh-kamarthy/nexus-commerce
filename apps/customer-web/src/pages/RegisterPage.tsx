import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, Link } from "react-router-dom";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Alert from "@mui/material/Alert";
import Typography from "@mui/material/Typography";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import { PersonOutlined, MailOutlined, LockOutlined } from "@mui/icons-material";
import { api, ApiError } from "../lib/api";
import { useAuthStore, type AuthUser } from "../store/auth";
import { AuthLayout } from "../components/ui/AuthLayout";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(10, "Password must be at least 10 characters"),
  displayName: z.string().min(1, "Name is required").max(120),
  agree: z.literal(true, { errorMap: () => ({ message: "Please accept the terms" }) }),
});
type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { agree: false as unknown as true },
  });
  const [serverError, setServerError] = useState<string | null>(null);

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    try {
      const res = await api<{ user: AuthUser; accessToken: string; refreshToken: string }>(
        "/v1/auth/register",
        { body: { email: data.email, password: data.password, displayName: data.displayName, role: "CUSTOMER" }, auth: false },
      );
      setSession({ user: res.user, accessToken: res.accessToken, refreshToken: res.refreshToken });
      navigate("/", { replace: true });
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : "Registration failed");
    }
  };

  const field = (name: "displayName" | "email" | "password", label: string, type = "text", icon: React.ReactNode) => (
    <Controller
      name={name}
      control={control}
      render={({ field: f }) => (
        <TextField
          {...f}
          label={label}
          type={type}
          fullWidth
          required
          error={!!errors[name]}
          helperText={errors[name]?.message}
          slotProps={{ input: { startAdornment: <InputAdornment position="start">{icon}</InputAdornment> } }}
        />
      )}
    />
  );

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join 12,000+ sellers and millions of happy shoppers"
      footer={
        <Typography variant="body2" color="text.secondary">
          Already have an account?{" "}
          <Link to="/login" style={{ color: "inherit", fontWeight: 700 }}>Sign in</Link>
        </Typography>
      }
    >
      <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ display: "flex", flexDirection: "column", gap: 2.25 }}>
        {field("displayName", "Full name", "text", <PersonOutlined fontSize="small" color="action" />)}
        {field("email", "Email", "email", <MailOutlined fontSize="small" color="action" />)}
        {field("password", "Password (min 10 chars)", "password", <LockOutlined fontSize="small" color="action" />)}
        <Controller
          name="agree"
          control={control}
          render={({ field }) => (
            <FormControlLabel
              control={<Checkbox {...field} checked={!!field.value} />}
              label={
                <Typography variant="caption" color={errors.agree ? "error" : "text.secondary"}>
                  I agree to the Terms of Service and Privacy Policy
                </Typography>
              }
            />
          )}
        />
        {errors.agree && <Alert severity="error" variant="outlined">{errors.agree.message}</Alert>}
        {serverError && <Alert severity="error" variant="outlined">{serverError}</Alert>}
        <Button type="submit" variant="contained" size="large" disabled={isSubmitting} sx={{ fontWeight: 700, py: 1.5 }}>
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </Box>
    </AuthLayout>
  );
}
