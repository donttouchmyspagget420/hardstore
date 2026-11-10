import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import { useToast } from "../context/toast-context";

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
};

function validate(values) {
  const errors = {};

  if (values.name.trim().length < 3) {
    errors.name = "Ingresá tu nombre completo (mínimo 3 caracteres).";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Ingresá un correo electrónico válido.";
  }

  if (values.password.length < 6) {
    errors.password = "La contraseña debe tener al menos 6 caracteres.";
  }

  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Las contraseñas no coinciden.";
  }

  return errors;
}

function Register() {
  const { register, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/perfil" replace />;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const nextErrors = validate(form);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    const result = await register({
      name: form.name,
      email: form.email,
      password: form.password,
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      showToast(result.error, "danger", "No se pudo crear la cuenta");
      return;
    }

    showToast(`Bienvenido/a, ${result.user.name}.`, "success", "Cuenta creada");
    navigate("/perfil", { replace: true });
  };

  const fieldClass = (name) =>
    `form-control${errors[name] ? " is-invalid" : ""}`;

  return (
    <section className="login-page py-4 py-lg-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-xl-10">
            <div className="card login-card border-0 shadow-lg">
              <div className="row g-0">
                <div className="col-lg-5 login-aside">
                  <Link
                    className="d-inline-flex align-items-center gap-2 mb-4 text-decoration-none"
                    to="/"
                  >
                    <span className="brand-mark">
                      <i
                        className="bi bi-pc-display-horizontal"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="fs-4 fw-bold text-white">
                      Hard<span className="text-brand">Store</span>
                    </span>
                  </Link>

                  <h1 className="h2 text-white mb-3">Creá tu cuenta</h1>
                  <p className="text-white-50 small mb-4">
                    Registrate para comprar, seguir tus pedidos, dejar opiniones
                    y acceder a tu historial desde cualquier dispositivo.{" "}
                  </p>
                </div>

                <div className="col-lg-7">
                  <div className="p-4 p-lg-5">
                    <span className="section-kicker">Registro</span>
                    <h2 className="h3 mb-1">Nueva cuenta</h2>
                    <p className="text-secondary mb-4">
                      Completá tus datos para empezar a comprar.
                    </p>

                    {error && (
                      <div
                        className="alert alert-danger d-flex align-items-center gap-2 py-2"
                        role="alert"
                      >
                        <i
                          className="bi bi-exclamation-circle-fill"
                          aria-hidden="true"
                        />
                        <span className="small">{error}</span>
                      </div>
                    )}

                    <form onSubmit={handleSubmit} noValidate>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="register-name">
                          Nombre completo
                        </label>
                        <div className="input-group">
                          <span className="input-group-text" aria-hidden="true">
                            <i className="bi bi-person" />
                          </span>
                          <input
                            id="register-name"
                            type="text"
                            name="name"
                            className={fieldClass("name")}
                            value={form.name}
                            onChange={handleChange}
                            placeholder="Ana Pérez"
                            autoComplete="name"
                          />
                          {errors.name && (
                            <div className="invalid-feedback">
                              {errors.name}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mb-3">
                        <label className="form-label" htmlFor="register-email">
                          Correo electrónico
                        </label>
                        <div className="input-group">
                          <span className="input-group-text" aria-hidden="true">
                            <i className="bi bi-envelope" />
                          </span>
                          <input
                            id="register-email"
                            type="email"
                            name="email"
                            className={fieldClass("email")}
                            value={form.email}
                            onChange={handleChange}
                            placeholder="usuario@hardstore.com"
                            autoComplete="email"
                          />
                          {errors.email && (
                            <div className="invalid-feedback">
                              {errors.email}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mb-3">
                        <label
                          className="form-label"
                          htmlFor="register-password"
                        >
                          Contraseña
                        </label>
                        <div className="input-group">
                          <span className="input-group-text" aria-hidden="true">
                            <i className="bi bi-lock" />
                          </span>
                          <input
                            id="register-password"
                            type={showPassword ? "text" : "password"}
                            name="password"
                            className={fieldClass("password")}
                            value={form.password}
                            onChange={handleChange}
                            placeholder="Mínimo 6 caracteres"
                            autoComplete="new-password"
                          />
                          <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() =>
                              setShowPassword((current) => !current)
                            }
                            aria-label={
                              showPassword
                                ? "Ocultar contraseñas"
                                : "Mostrar contraseñas"
                            }
                          >
                            <i
                              className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}
                              aria-hidden="true"
                            />
                          </button>
                          {errors.password && (
                            <div className="invalid-feedback">
                              {errors.password}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mb-4">
                        <label
                          className="form-label"
                          htmlFor="register-confirm-password"
                        >
                          Repetir contraseña
                        </label>
                        <div className="input-group">
                          <span className="input-group-text" aria-hidden="true">
                            <i className="bi bi-shield-lock" />
                          </span>
                          <input
                            id="register-confirm-password"
                            type={showPassword ? "text" : "password"}
                            name="confirmPassword"
                            className={fieldClass("confirmPassword")}
                            value={form.confirmPassword}
                            onChange={handleChange}
                            placeholder="Repetí la contraseña"
                            autoComplete="new-password"
                          />
                          {errors.confirmPassword && (
                            <div className="invalid-feedback">
                              {errors.confirmPassword}
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="btn btn-brand btn-lg w-100"
                        disabled={submitting}
                      >
                        {submitting && (
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            aria-hidden="true"
                          />
                        )}
                        Crear cuenta
                        <i
                          className="bi bi-person-plus ms-2"
                          aria-hidden="true"
                        />
                      </button>
                    </form>
                    <p className="small mb-0 mt-2">
                      ¿Ya tenés una cuenta?{" "}
                      <Link to="/login">Iniciar sesión</Link>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Register;
