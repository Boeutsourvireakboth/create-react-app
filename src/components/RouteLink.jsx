export function RouteLink({ href, navigate, className = "", children }) {
    function handleClick(event) {
        if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
        ) {
            return;
        }

        event.preventDefault();
        navigate(href);
    }

    return (
        <a href={href} className={className} onClick={handleClick}>
            {children}
        </a>
    );
}
