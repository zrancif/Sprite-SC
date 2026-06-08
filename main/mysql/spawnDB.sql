create database ssc_auth;
use ssc_auth;
create table users (
	id int auto_increment primary key,
    username varchar(20) not null unique,
    password varchar(50) not null
    );