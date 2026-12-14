import { Link } from "react-router-dom";
import { CandyMark } from "@/components/brand/Logo";

export default function PageNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 sprinkles">
      <div className="max-w-md w-full text-center bg-white rounded-3xl p-10 sticker">
        <CandyMark className="w-20 h-20 mx-auto mb-4 animate-wobble" />
        <h1 className="font-heading text-6xl font-bold text-primary">404</h1>
        <h2 className="font-heading text-2xl font-semibold mt-2 mb-2">¡Ups! Este dulce se perdió</h2>
        <p className="font-body text-muted-foreground mb-8">La página que buscas no existe o fue movida.</p>
        <Link to="/" className="inline-flex bg-primary text-white font-heading px-6 h-12 items-center rounded-full sticker sticker-hover">
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
