<?php
/* AAM found in search (26 Dec 2026). WPCode: Add Snippet > PHP Snippet > "Run everywhere". Copy everything below the first line.
   What it does:
   1. Adds "who Alex Attard is" to the data Yoast writes for search engines on every page: teacher, instruments, online, degrees, his profiles.
   2. Keeps the two old lesson addresses (they forward to the home page) out of the sitemap.
   3. Tells Bing and the other IndexNow search engines when a public page or post is published or changed.
   The IndexNow key is public by design: search engines read it at /<key>.txt to see that the notice came from this site.
   To undo: switch the snippet off in WPCode. */

if ( ! defined( 'AAM_INDEXNOW_KEY' ) ) { define( 'AAM_INDEXNOW_KEY', 'e8042d79a7c62c3cb50c8c2b74331470' ); }

// 1. who he is
add_filter( 'wpseo_schema_graph', function ( $graph ) {
	if ( ! is_array( $graph ) ) { return $graph; }
	$home   = home_url( '/' );
	$person = $home . '#alex-attard';
	$same   = array(
		'https://www.youtube.com/@AlexAttardMusic',
		'https://www.instagram.com/alexattardmusic/',
		'https://www.yelp.com/biz/alex-attard-music-hayward',
	);
	foreach ( $graph as $i => $piece ) {
		if ( is_array( $piece ) && isset( $piece['@id'] ) && $home . '#organization' === $piece['@id'] ) {
			$graph[ $i ]['founder']     = array( '@id' => $person );
			$graph[ $i ]['sameAs']      = $same;
			$graph[ $i ]['description'] = 'Live one-on-one online lessons in saxophone, clarinet, flute and piano for kids, teens and adults, taught by Alex Attard, with free practice apps and play-along books.';
		}
	}
	$graph[] = array(
		'@type'            => 'Person',
		'@id'              => $person,
		'name'             => 'Alex Attard',
		'url'              => home_url( '/alex-attard-about/' ),
		'image'            => home_url( '/wp-content/uploads/2025/03/Alex-looking-up-800-x-835.webp' ),
		'jobTitle'         => 'Saxophonist and online music teacher',
		'description'      => 'Saxophonist and music teacher. He teaches saxophone, clarinet, flute and piano online, one on one, and plays saxophone at weddings and events. He has taught for 13 years and holds a bachelor\'s and a master\'s degree in music, specializing in jazz, from California State University, East Bay.',
		'worksFor'         => array( '@id' => $home . '#organization' ),
		'alumniOf'         => array( '@type' => 'CollegeOrUniversity', 'name' => 'California State University, East Bay', 'url' => 'https://www.csueastbay.edu/' ),
		'knowsAbout'       => array( 'Saxophone', 'Clarinet', 'Flute', 'Piano', 'Jazz improvisation', 'Music theory', 'Online music lessons' ),
		'sameAs'           => $same,
	);
	$graph[] = array(
		'@type'            => 'Service',
		'@id'              => $home . '#online-lessons',
		'name'             => 'Online saxophone, clarinet, flute and piano lessons',
		'serviceType'      => 'Online music lessons',
		'url'              => home_url( '/saxophone-flute-clarinet-piano-lessons/' ),
		'provider'         => array( '@id' => $person ),
		'audience'         => array( '@type' => 'Audience', 'audienceType' => 'Kids, teens and adults, beginner to advanced' ),
		'availableChannel' => array( '@type' => 'ServiceChannel', 'serviceUrl' => home_url( '/contact/' ), 'availableLanguage' => 'en' ),
	);
	return $graph;
}, 20 );

// 2. the two old addresses
add_filter( 'wpseo_exclude_from_sitemap_by_post_ids', function ( $ids ) { return array_merge( (array) $ids, array( 1710, 2485 ) ); } );

// 3. tell the search engines
add_action( 'init', function () {
	$path = isset( $_SERVER['REQUEST_URI'] ) ? strtok( $_SERVER['REQUEST_URI'], '?' ) : '';
	if ( '/' . AAM_INDEXNOW_KEY . '.txt' !== $path ) { return; }
	status_header( 200 );
	header( 'Content-Type: text/plain; charset=utf-8' );
	echo AAM_INDEXNOW_KEY;
	exit;
}, 0 );
add_action( 'wp_after_insert_post', function ( $id, $post ) {
	if ( wp_is_post_revision( $id ) || wp_is_post_autosave( $id ) || ! in_array( $post->post_type, array( 'page', 'post' ), true ) ) { return; }
	if ( 'publish' !== $post->post_status || '' !== $post->post_password || in_array( (int) $id, array( 1710, 2485 ), true ) ) { return; }
	if ( '1' === (string) get_post_meta( $id, '_yoast_wpseo_meta-robots-noindex', true ) ) { return; }
	if ( ! wp_next_scheduled( 'aam_indexnow', array( (int) $id ) ) ) { wp_schedule_single_event( time() + 120, 'aam_indexnow', array( (int) $id ) ); }   // two minutes: several saves in a row become one notice
}, 10, 2 );
add_action( 'aam_indexnow', function ( $id ) {
	if ( 'publish' !== get_post_status( $id ) ) { return; }
	$r = wp_remote_post( 'https://api.indexnow.org/indexnow', array(
		'timeout' => 10,
		'headers' => array( 'Content-Type' => 'application/json; charset=utf-8' ),
		'body'    => wp_json_encode( array( 'host' => wp_parse_url( home_url(), PHP_URL_HOST ), 'key' => AAM_INDEXNOW_KEY, 'urlList' => array( get_permalink( $id ) ) ) ),
	) );
	update_option( 'aam_indexnow_last', array( 'when' => gmdate( 'c' ), 'url' => get_permalink( $id ), 'answer' => is_wp_error( $r ) ? $r->get_error_message() : wp_remote_retrieve_response_code( $r ) ), false );
} );
