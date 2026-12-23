<?php
/* AAM site protections (23 Dec 2026). WPCode: Add Snippet > PHP Snippet > "Run everywhere". Copy everything below the first line.
   What it does, for visitors who are not signed in:
   1. The old remote sign-in (xmlrpc.php) is off: it lets a robot try hundreds of passwords in one request.
   2. The names of the people who can sign in are not given out (REST users, ?author=1, author pages, the sitemap, link previews).
   3. A failed sign-in never says whether the name exists.
   4. Browsers are told: only this site may frame its pages, no guessing file types, https only.
   5. No pingbacks, and a hidden box that catches comment robots. Readers can still comment; Alex approves the first one from each person.
   To undo: switch the snippet off in WPCode. */

// 1. the old remote sign-in
if ( defined( 'XMLRPC_REQUEST' ) && XMLRPC_REQUEST ) { status_header( 403 ); exit; }
add_filter( 'xmlrpc_enabled', '__return_false' );
add_filter( 'xmlrpc_methods', '__return_empty_array' );
remove_action( 'wp_head', 'rsd_link' );
add_filter( 'wp_headers', function ( $h ) { unset( $h['X-Pingback'] ); return $h; } );

// 2. names
add_filter( 'rest_pre_dispatch', function ( $result, $server, $request ) {
	if ( preg_match( '#^/wp/v2/users(/|$)#i', $request->get_route() ) && ! is_user_logged_in() ) {
		return new WP_Error( 'rest_forbidden', 'Sign in first.', array( 'status' => 401 ) );
	}
	return $result;
}, 10, 3 );
add_action( 'template_redirect', function () {
	if ( ! is_user_logged_in() && ( is_author() || isset( $_GET['author'] ) ) ) { wp_safe_redirect( home_url( '/' ), 301 ); exit; }
}, 0 );
add_filter( 'redirect_canonical', function ( $to ) { return isset( $_GET['author'] ) && ! is_user_logged_in() ? false : $to; } );      // before WordPress sends ?author=1 on to /author/<name>/
add_filter( 'wp_sitemaps_add_provider', function ( $p, $name ) { return 'users' === $name ? false : $p; }, 10, 2 );
add_filter( 'oembed_response_data', function ( $d ) { unset( $d['author_url'] ); $d['author_name'] = get_bloginfo( 'name' ); return $d; } );
add_filter( 'author_link', function ( $url ) { return is_user_logged_in() ? $url : home_url( '/' ); } );
add_filter( 'wpseo_schema_graph', function ( $graph ) {                // Yoast's data for Google: the writer's page is the home page
	if ( ! is_array( $graph ) ) { return $graph; }
	foreach ( $graph as $i => $piece ) {
		if ( is_array( $piece ) && isset( $piece['url'] ) && is_string( $piece['url'] ) && false !== strpos( $piece['url'], '/author/' ) ) { $graph[ $i ]['url'] = home_url( '/' ); }
	}
	return $graph;
} );
add_filter( 'wpseo_sitemap_exclude_author', '__return_empty_array' );

// 3. a failed sign-in
add_filter( 'login_errors', function ( $msg ) {
	global $errors;
	$codes = is_wp_error( $errors ) ? $errors->get_error_codes() : array();
	return array_intersect( $codes, array( 'invalid_username', 'invalid_email', 'incorrect_password', 'invalidcombo' ) ) ? 'Those details do not match. Check them and try again.' : $msg;
} );

// 4. headers
add_action( 'send_headers', function () {
	if ( headers_sent() ) { return; }
	header( 'X-Frame-Options: SAMEORIGIN' );
	header( 'X-Content-Type-Options: nosniff' );
	header( 'Referrer-Policy: strict-origin-when-cross-origin' );
	if ( is_ssl() ) { header( 'Strict-Transport-Security: max-age=15552000' ); }
} );

// 5. comments: readers may write (Alex approves the first one from each person); pingbacks are only ever spam, and so is a comment that fills a box nobody sees
add_filter( 'pings_open', '__return_false', 99 );
add_filter( 'rest_allow_anonymous_comments', '__return_false' );
add_action( 'comment_form', function () { echo '<p style="display:none" aria-hidden="true"><label>Leave this empty <input type="text" name="aam_web" tabindex="-1" autocomplete="off"></label></p>'; } );
add_filter( 'preprocess_comment', function ( $c ) {
	if ( ! is_user_logged_in() && ! empty( $_POST['aam_web'] ) ) { wp_die( 'This comment could not be posted.', '', array( 'response' => 403 ) ); }
	return $c;
} );
