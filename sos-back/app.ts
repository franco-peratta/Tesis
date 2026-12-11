import express from "express"
import routes from "./src/routes/index"
import * as dotenv from "dotenv"
import cors, { CorsOptions } from "cors"
import morgan from "morgan"
import { getJwtSecret } from "./src/config/jwt"
import { bootstrapAdmin } from "./src/config/bootstrapAdmin"

const app = express()

// init dotenv
dotenv.config()

// Sin un JWT_SECRET válido el servidor no arranca: mejor fallar al desplegar
// que firmar tokens con un secreto adivinable.
getJwtSecret()

// Render pone un proxy adelante: sin esto todas las peticiones parecen venir
// de la misma IP y el límite de intentos de login sería global.
app.set("trust proxy", 1)

//PORT
app.set("port", 3000)

// CORS
const corsOptions: CorsOptions = {
	origin: function (origin, callback) {
		const allowedOrigins = [
			"https://tesis-sable.vercel.app",
			"https://tesis-7gu6.vercel.app"
		];

		// localhost (cualquier puerto) solo en desarrollo.
		const isLocalhost =
			process.env.NODE_ENV !== "production" &&
			/^http:\/\/localhost(:\d+)?$/.test(origin || "");

		if (!origin || allowedOrigins.includes(origin) || isLocalhost) {
			callback(null, true);
		} else {
			callback(new Error("Not allowed by CORS"));
		}
	},
	credentials: true,
	optionsSuccessStatus: 200,
	methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
	allowedHeaders:
		"Content-Type, Authorization, Content-Length, X-Requested-With, Accept"
};

app.use(cors(corsOptions))

//middlewares
app.use(express.json({ limit: "1mb" }))
app.disable("x-powered-by")
app.use(express.urlencoded({ extended: true }))
app.use(morgan("combined"))

//routes
app.use("/", routes)

bootstrapAdmin().catch((error) => {
	console.error("No se pudo crear el administrador", error)
})

app.listen(process.env.PORT || 3000, () => {
	console.log(`Server started on ${process.env.HOST}:${process.env.PORT || 3000}`)
})
