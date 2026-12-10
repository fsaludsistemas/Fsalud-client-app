import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { createPeriodo, getPeriodos } from "../api/apiClient";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

const EMPTY_FORM = { year: String(new Date().getFullYear()), semester: "1" };

const getPeriodValue = (period) => period?.periodo || period?.id || "";

export default function PeriodosCrud() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [periodos, setPeriodos] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const allowed = user?.permiso === "SISTEMAS";

  const load = async () => {
    try {
      setPeriodos(await getPeriodos() || []);
    } catch (err) {
      setError(err.response?.data?.message || "No se pudieron cargar los periodos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!allowed) return undefined;

    let active = true;
    const fetchPeriodos = async () => {
      try {
        const data = await getPeriodos();
        if (active) setPeriodos(data || []);
      } catch (err) {
        if (active) setError(err.response?.data?.message || "No se pudieron cargar los periodos.");
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchPeriodos();
    return () => { active = false; };
  }, [allowed]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    const periodo = `${form.year.trim()}-${form.semester}`;

    if (!/^\d{4}-[1-2]$/.test(periodo)) {
      setError("El periodo debe tener el formato YYYY-1 o YYYY-2.");
      return;
    }

    setSaving(true);
    try {
      await createPeriodo({ periodo });
      setOpen(false);
      setSuccess(`El periodo ${periodo} fue creado correctamente.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo crear el periodo.");
    } finally {
      setSaving(false);
    }
  };

  if (!allowed) {
    return <Alert severity="error">No tienes permiso para gestionar periodos.</Alert>;
  }

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
        <IconButton onClick={() => navigate("/")} aria-label="Volver al dashboard">
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" sx={{ fontWeight: "bold", flexGrow: 1 }}>
          Gestión de Periodos
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => {
            setForm(EMPTY_FORM);
            setError("");
            setOpen(true);
          }}
        >
          Nuevo periodo
        </Button>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>{success}</Alert>}

      {loading ? (
        <Box display="flex" justifyContent="center" py={8}><CircularProgress /></Box>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow><TableCell sx={{ fontWeight: "bold" }}>Periodo</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {periodos
                .slice()
                .sort((a, b) => getPeriodValue(b).localeCompare(getPeriodValue(a)))
                .map((periodo) => (
                  <TableRow key={periodo.id || periodo.periodo}>
                    <TableCell>{getPeriodValue(periodo)}</TableCell>
                  </TableRow>
                ))}
              {!periodos.length && <TableRow><TableCell>No hay periodos registrados.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={open} onClose={() => !saving && setOpen(false)} fullWidth maxWidth="xs">
        <form onSubmit={handleSubmit}>
          <DialogTitle sx={{ fontWeight: "bold" }}>Nuevo periodo</DialogTitle>
          <DialogContent>
            <Stack direction="row" spacing={2} sx={{ pt: 1 }}>
              <TextField
                label="Año"
                name="year"
                value={form.year}
                onChange={(event) => setForm((current) => ({ ...current, year: event.target.value }))}
                inputProps={{ inputMode: "numeric", maxLength: 4 }}
                required
                fullWidth
              />
              <TextField
                select
                label="Semestre"
                name="semester"
                value={form.semester}
                onChange={(event) => setForm((current) => ({ ...current, semester: event.target.value }))}
                required
                fullWidth
              >
                <MenuItem value="1">1</MenuItem>
                <MenuItem value="2">2</MenuItem>
              </TextField>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
              Se creará con el formato año-semestre, por ejemplo 2027-1.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)} disabled={saving}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? "Creando..." : "Crear"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
