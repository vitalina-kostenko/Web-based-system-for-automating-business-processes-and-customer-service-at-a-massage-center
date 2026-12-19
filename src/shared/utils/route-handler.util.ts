// utils
export function withErrorHandling<Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      console.error("route error", error);
      return Response.json({ error: "Внутрішня помилка сервера. Спробуйте пізніше." }, { status: 500, headers: { "Cache-Control": "no-store" } });
    }
  };
}
