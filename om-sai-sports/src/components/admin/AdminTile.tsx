import type { CSSProperties, ReactNode } from "react";

export type AdminTileVariant =
  | "plain"
  | "hero"
  | "stats"
  | "form"
  | "preview"
  | "upload"
  | "library";

type AdminTileProps = {
  variant?: AdminTileVariant;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  "aria-labelledby"?: string;
  "aria-label"?: string;
};

/** Shared bento tile used by every admin page. */
export function AdminTile({
  variant = "plain",
  className = "",
  style,
  children,
  ...rest
}: AdminTileProps) {
  const classes = [
    "admin-tile",
    variant === "plain" ? "" : `admin-tile-${variant}`,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section className={classes} style={style} {...rest}>
      {children}
    </section>
  );
}

type AdminTileHeadProps = {
  eyebrow: string;
  title: ReactNode;
  desc?: ReactNode;
  index?: string;
  as?: "h2" | "h3" | "h4";
  className?: string;
  style?: CSSProperties;
  titleStyle?: CSSProperties;
  children?: ReactNode;
};

/** Eyebrow + title + optional description / section index / trailing action. */
export function AdminTileHead({
  eyebrow,
  title,
  desc,
  index,
  as: Heading = "h2",
  className = "",
  style,
  titleStyle,
  children,
}: AdminTileHeadProps) {
  return (
    <div className={`admin-tile-head${className ? ` ${className}` : ""}`} style={style}>
      <div>
        <span className="admin-eyebrow">{eyebrow}</span>
        <Heading className="admin-tile-title" style={titleStyle}>
          {title}
        </Heading>
        {desc ? <p className="admin-tile-desc">{desc}</p> : null}
      </div>
      {index ? <span className="admin-tile-index">{index}</span> : null}
      {children}
    </div>
  );
}
